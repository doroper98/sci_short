import json
with open('voice/timeline.json') as source, open('cuts','w') as out:
 for scene in json.load(source)['scenes']:
  print(scene['id'],scene['start'],scene['end'],file=out)
