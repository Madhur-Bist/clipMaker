import json
import sys
from faster_whisper import WhisperModel

audio_path = sys.argv[1]
output_path = sys.argv[2]

model = WhisperModel("base", device="cpu", compute_type="int8")
segments, info = model.transcribe(audio_path, beam_size=5, word_timestamps=True)

result = {"segments": [], "language": info.language}
for seg in segments:
    words_list = []
    if seg.words:
        for w in seg.words:
            words_list.append({
                "start": round(w.start, 2),
                "end": round(w.end, 2),
                "word": w.word,
                "confidence": round(w.probability, 3)
            })
    result["segments"].append({
        "start": round(seg.start, 2),
        "end": round(seg.end, 2),
        "text": seg.text.strip(),
        "confidence": round(seg.avg_logprob if hasattr(seg, 'avg_logprob') else 0.5, 3),
        "words": words_list
    })

with open(output_path, "w") as f:
    json.dump(result, f, indent=2)
