#!/bin/bash
# «... إلا هي أكبر ...» (43:48, Hafs numbering) read aloud in prayer mode: with ideal synthetic phonemes the engine emits «الله أكبر» and the text goes dark ~2 s.
# Expected: text stays. NOT reproduced with a real recording (see lookalike_ayat_real_audio_prayer.py).  usage: ayah_43_48...sh [url]
cd "$(dirname "$0")"; for h in amen takbir amen; do python3 prayer_ayat_like_prayer_words.py only=43:48 how=$h $1 | cut -c1-300; done
