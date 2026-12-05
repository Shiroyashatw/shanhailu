#!/usr/bin/env python3
"""build_bgm.py -- 把《山海錄》選定的 13 首 BGM 轉成 Ogg Vorbis，再打成 audio/bgm-<包名>.bin。

原始音檔（OpenTracks 條款禁止散布，見 audio/README.md）只在作者的機器上，不進 git。
這支腳本在有原始檔的機器上跑；遊戲本身（瀏覽器）只讀 .bin，不需要它。

用法：
  python3 tools/build_bgm.py build  [--src DIR] [--out DIR]   轉檔並打包
  python3 tools/build_bgm.py verify [--src DIR] [--out DIR]   解包、ffprobe，長度與原檔差 < 0.2 秒
  python3 tools/build_bgm.py unpack BIN [OUTDIR]               解單一包成 .ogg（只給檢查用，別提交）

需要 ffmpeg（libvorbis）與 ffprobe。格式見 audio/README.md。
"""
import argparse, hashlib, json, os, struct, subprocess, sys, tempfile

MAGIC = b'SHLB'
VERSION = 1
KEY = b'shanhailu-bgm-v1'           # 混淆用，不是秘密（見 README）
BITRATE = '96k'
RATE = '44100'
CHANNELS = '2'
TOL = 0.2                            # 秒：驗證時與原檔長度的容許差

DEFAULT_SRC = '/workspace/shanhailu-audio-candidates'

# id -> (包名, 原檔相對路徑)。id 與 js/audio_config.js 一致。
TRACKS = [
    ('title_oriental',        'boot',    'bgm/標題/oriental-Shadowfire452.wav'),
    ('death_zannen',          'boot',    'bgm/死亡短曲/18061-残念でした-のる.mp3'),
    ('town_chugokucha',       'town',    'bgm/鎮日/20310-中国茶-Merry-bad-ending.mp3'),
    ('town_garando',          'town',    'bgm/鎮日/9516-伽藍道-かずち.mp3'),
    ('event_han',             'town',    'bgm/鎮日/13232-中華料理屋のハンさん-MAKOOTO.mp3'),
    ('city_chinese_trad',     'town',    'bgm/鎮日/chinese-traditional-AtlasAudio.mp3'),
    ('town_night_liyan',      'town',    'bgm/鎮夜/liyan-elerya.mp3'),
    ('travel_jade_throne',    'travel',  'bgm/旅途/views-from-atop-the-jade-kings-throne-Hitctrl.ogg'),
    ('wild_night_darkforest', 'travel',  'bgm/荒野夜/dark-forest-theme-cynicmusic.mp3'),
    ('battle_longtaiko',      'combat',  'bgm/戰鬥/23222-t2-龍太鼓-伊藤ケイスケ-loop.mp3'),
    ('battle_thunder_road',   'combat',  'bgm/戰鬥/5915-Chinese-Thunder-Road-F3.mp3'),
    ('battle_yuanyangdao',    'combat',  'bgm/戰鬥/14220-t2-鴛鴦刀-秦暁-loop.mp3'),
    ('dungeon_loopable',      'dungeon', 'bgm/地城暗路/loopable-dungeon-ambience-JaggedStone.ogg'),
]
PACKS = ['boot', 'town', 'travel', 'combat', 'dungeon']


def xor(data, key=KEY):
    """以 key 循環 XOR；索引從該曲第 0 個位元組算起。"""
    n = len(key)
    return bytes(b ^ key[i % n] for i, b in enumerate(data))


def duration(path):
    out = subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                   '-of', 'default=nw=1:nk=1', path], text=True)
    return float(out.strip())


def encode(src, dst):
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vn', '-map_metadata', '-1',
                           '-fflags', '+bitexact', '-c:a', 'libvorbis', '-b:a', BITRATE,
                           '-ar', RATE, '-ac', CHANNELS, '-f', 'ogg', dst])


def pack_bytes(entries):
    """entries: [(id, ogg_bytes, dur_s)] -> bin bytes。"""
    cat, blobs, off = [], [], 0
    for tid, ogg, dur in entries:
        cat.append({'id': tid, 'off': off, 'len': len(ogg), 'dur': round(dur, 3),
                    'sha256': hashlib.sha256(ogg).hexdigest()})
        blobs.append(xor(ogg))
        off += len(ogg)
    cj = json.dumps({'v': VERSION, 'tracks': cat}, ensure_ascii=True, separators=(',', ':')).encode('ascii')
    return MAGIC + struct.pack('<HHI', VERSION, 0, len(cj)) + cj + b''.join(blobs)


def unpack_bytes(buf):
    """bin bytes -> [(entry_dict, ogg_bytes)]；檢查魔術字、版本、sha256。"""
    if buf[:4] != MAGIC:
        raise ValueError('bad magic')
    ver, _rsv, clen = struct.unpack('<HHI', buf[4:12])
    if ver != VERSION:
        raise ValueError('bad version %d' % ver)
    cat = json.loads(buf[12:12 + clen].decode('ascii'))
    base = 12 + clen
    out = []
    for e in cat['tracks']:
        ogg = xor(buf[base + e['off']: base + e['off'] + e['len']])
        if hashlib.sha256(ogg).hexdigest() != e['sha256']:
            raise ValueError('sha256 mismatch: ' + e['id'])
        if ogg[:4] != b'OggS':
            raise ValueError('not ogg: ' + e['id'])
        out.append((e, ogg))
    return out


def build(src, out):
    os.makedirs(out, exist_ok=True)
    sizes = {}
    with tempfile.TemporaryDirectory() as tmp:
        for pack in PACKS:
            entries = []
            for tid, p, rel in TRACKS:
                if p != pack:
                    continue
                s = os.path.join(src, rel)
                if not os.path.isfile(s):
                    sys.exit('missing source: ' + rel)
                d = os.path.join(tmp, tid + '.ogg')
                encode(s, d)
                with open(d, 'rb') as f:
                    entries.append((tid, f.read(), duration(d)))
            data = pack_bytes(entries)
            path = os.path.join(out, 'bgm-%s.bin' % pack)
            with open(path, 'wb') as f:
                f.write(data)
            sizes[pack] = len(data)
            print('%-8s %2d tracks %9d bytes  %s' % (pack, len(entries), len(data), path))
    print('total %d bytes (%.2f MB)' % (sum(sizes.values()), sum(sizes.values()) / 1048576))


def verify(src, out):
    bad, n = 0, 0
    with tempfile.TemporaryDirectory() as tmp:
        for pack in PACKS:
            with open(os.path.join(out, 'bgm-%s.bin' % pack), 'rb') as f:
                items = unpack_bytes(f.read())
            for e, ogg in items:
                p = os.path.join(tmp, e['id'] + '.ogg')
                with open(p, 'wb') as f:
                    f.write(ogg)
                rel = next(r for t, _, r in TRACKS if t == e['id'])
                a, b = duration(p), duration(os.path.join(src, rel))
                # 解碼一遍確認真的能播
                subprocess.check_call(['ffmpeg', '-v', 'error', '-i', p, '-f', 'null', '-'])
                ok = abs(a - b) < TOL
                n += 1
                bad += 0 if ok else 1
                print('%-8s %-22s ogg %8.3fs  src %8.3fs  diff %+.3f  %s' % (pack, e['id'], a, b, a - b, 'OK' if ok else 'FAIL'))
    print('%d tracks, %d failed' % (n, bad))
    return bad == 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['build', 'verify', 'unpack'])
    ap.add_argument('args', nargs='*')
    ap.add_argument('--src', default=DEFAULT_SRC)
    ap.add_argument('--out', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'))
    a = ap.parse_args()
    if a.cmd == 'build':
        build(a.src, a.out)
    elif a.cmd == 'verify':
        sys.exit(0 if verify(a.src, a.out) else 1)
    else:
        with open(a.args[0], 'rb') as f:
            items = unpack_bytes(f.read())
        od = a.args[1] if len(a.args) > 1 else '.'
        os.makedirs(od, exist_ok=True)
        for e, ogg in items:
            with open(os.path.join(od, e['id'] + '.ogg'), 'wb') as f:
                f.write(ogg)
            print(e['id'], e['len'], e['dur'])


if __name__ == '__main__':
    main()
