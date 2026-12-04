"""零件庫。場景檔開頭寫：from iso import *；from kit import *
新零件照種類放進對應的檔；某一類長到三、四百行再拆新檔，然後在這裡多加一行。只有一個場景會用到的東西留在場景檔裡，不要放進來。
  shell      建築的殼：切開的室內牆 room、屋頂（瓦色 ROOFS）：人字頂 gable_roof、四面坡／歇山 hip_roof、單坡 lean_roof、腰簷 skirt、門 doorway、匾 plaque、幌子 banner
  furniture  家具：貨架 shelf、抽屜櫃 cabinet、櫃檯 counter、桌 table、凳 stool／bench、展示檯 cloth_table、榻 bed、樓梯 stairs、柴堆 woodpile
  props      小物：燭台、壁燈、算盤、天平、箱子、落地燈、燈籠、石獅、竹匾、煙、熱氣、旗、板車
  nature     自然物：樹、草、蘆葦、枯樹、枯木、石頭、白骨、螢火
  terrain    地形：字元地圖 tilemap、不規則水面 marsh、泥地 mud_tex、深水 deep
  gather     採集點：node（毒藤、沼鐵、神骨、蛭跡）、stands
  stilt      水邊木構：棧道 boardwalk、高腳屋 stilt_house、標竿 pole、平底船 punt
"""
from .shell import *
from .furniture import *
from .props import *
from .nature import *
from .terrain import *
from .gather import *
from .stilt import *
