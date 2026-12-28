"""Makes the two panel pictures for the Standard of Ur from the Wikimedia Commons photographs.
Usage: python3 -I tools/ur_photos.py <war photo> <peace photo> site/ur"""
import sys
from PIL import Image
for src, name, box, gamma in ((sys.argv[1], 'war', (0, .008, 1, .984), .92), (sys.argv[2], 'peace', (.001, .004, .999, .995), .8)):
    im = Image.open(src).convert('RGB'); w, h = im.size
    im = im.crop((round(box[0] * w), round(box[1] * h), round(box[2] * w), round(box[3] * h))).resize((2800, 1222), Image.LANCZOS)      # both panels are 504 x 220 mm
    im.point([round(255 * (v / 255) ** gamma) for v in range(256)] * 3).save(f'{sys.argv[3]}/{name}.webp', quality=80, method=6)
