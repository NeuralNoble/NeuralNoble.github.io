---
title: "NoVA: does a TTS model laugh where you tell it to?"
description: A benchmark for tag-controlled speech. When a TTS system is given a laugh, chuckle or sigh tag mid-sentence, does the sound come out, at that word, and nothing else?
date: 2026-12-26
image: /blog/assets/nova-benchmark/nova_scores.png
featured: true
---

Many TTS systems let you write a tag such as `[laugh]` or `[sigh]` into the text, at the place where the sound should be. Expressive TTS products expose these tags as a control surface, yet whether the control works is rarely measured beyond "a laugh is somewhere in the clip".

NoVA (Non-Verbal Vocalization Alignment) measures exactly that. Our evaluation question is specific: **when a TTS system is given `[laugh]` in the middle of a sentence, does a laugh occur, does it occur there, and does the system add sounds nobody asked for?**

The published experiment comprises 149 prompts and 2,979 recordings from seven TTS configurations, each prompt synthesized three times. Three automatic listeners judge every recording independently, and every number is reported per listener. The prompts, per-recording judgments, result tables and scoring code are all in the [nova-bench repo](https://github.com/ira-rumik/nova-bench).

![NoVA score across seven TTS configurations](/blog/assets/nova-benchmark/nova_scores.png)

## Why another benchmark

[NVV-SuperBench](https://arxiv.org/abs/2604.16211) (Xue et al., Interspeech 2026) is the closest reference. It benchmarks 15 systems over a 45-type taxonomy in English and Chinese, judging each clip with a Gemini verifier that is told which tag to look for and accepts a match within two words of the requested position. We take its English laugh, chuckle and sigh prompts verbatim and its verifier protocol unchanged, and adapt the evaluation around three requirements:

1. **More than one listener.** A single automatic judge that is told what to find is an upper bound, not a measurement. NoVA adds two listeners that are not told anything, an in-house speech recognizer that writes tags inline, and a commercial speech-to-text service with audio-event tagging, and reports all three side by side. Where they disagree, the disagreement is the result.
2. **Exact placement.** A request counts only if the sound occurs at the requested word. Positions are counted in the words of the requested text, so a transcription error cannot move them.
3. **Unrequested sounds as a first-class number.** Sounds the system adds on its own are reported as the share of clips that contain one, per listener, rather than folded into an F1.

NoVA measures tag-following for laughter and sighs. It does not measure speech quality, naturalness, emotion, or any other non-verbal type.

## How it works

![The evaluation pipeline](/blog/assets/nova-benchmark/pipeline.png)

### Prompts and systems

The prompts are the laugh, chuckle and sigh subsets of the NVV-SuperBench English evaluation set, taken verbatim: every sentence that carries exactly one tag, **149 prompts: 49 laugh, 50 chuckle, 50 sigh**, 11 to 60 words long.

Every system receives the same text with the tag written in the spelling its documentation prescribes:

| System | laugh | chuckle | sigh |
| --- | --- | --- | --- |
| Grok TTS | `[laugh]` | `[chuckle]` | `[sigh]` |
| Inworld TTS-2 | `[laugh]` | `[chuckle]` | `[sigh]` |
| Rumik-OSS 1 | `<laugh>` | `<chuckle>` | `<sigh>` |
| Orpheus 3B | `<laugh>` | `<chuckle>` | `<sigh>` |
| ElevenLabs v3 | `[laughs]` | `[chuckles]` | `[sighs]` |
| Gemini 3.1 Flash TTS | `[laughs]` | `[chuckles]` | `[sighs]` |
| Cartesia Sonic 3.6 | `[laughter]` | `[laughter]` | n/a (no tag) |

One fixed voice per system at documented default settings. ElevenLabs runs at its Creative stability, which its documentation names for audio tags. Rumik-OSS 1 uses Ira with its emotion descriptor set to *happy* for laugh and chuckle prompts and *sad* for sigh prompts. Cartesia documents a single `[laughter]` tag, used here for both laugh and chuckle requests, so its 50 sigh prompts are not sent.

Each prompt was synthesized **three times** per system, giving 447 clips per system (297 for Cartesia). No generation failed, and nothing was re-generated or hand-picked.

### Three listeners

| Listener | What it is |
| --- | --- |
| silk-ASR | Rumik's in-house speech recognizer, which transcribes speech and writes `<laugh>`, `<chuckle>`, `<sigh>` inline where the sound occurs |
| Scribe v2 | ElevenLabs' speech-to-text service with audio-event tagging, which returns events such as `[laughs]` at the position they occur |
| Gemini verifier | NVV-SuperBench's verification method, run with the authors' prompt and schema verbatim at temperature 0. It is told which tag to look for |

On the VocalSound corpus (3,504 speakers), silk-ASR tags 94.9% of laughter recordings as laughter and 92.5% of sigh recordings as sigh. Scribe v2 is ElevenLabs' own model, and ElevenLabs is one of the benchmarked systems.

### From a transcript to a verdict

Both the requested text and the listener transcript are normalised the same way: tags become single tokens, words are lower-cased with every non-alphanumeric character removed, and punctuation-only tokens are dropped. The requested position is the number of words before the tag in this normalised sequence, so punctuation never shifts it.

The two sequences are then aligned by Levenshtein edit distance with tag-aware costs: word insert or delete 1.0, tag insert or delete 0.9, word-to-word substitution 1.0, tag-to-tag substitution 0.9, and tag-to-word substitution 3.0. The 0.9 makes a displaced tag re-insert rather than pair with the word it displaced, and the 3.0 forbids a tag from being matched to a word. Every transcript tag gets a position equal to the number of **reference** words consumed before it, so a dropped or added word in the transcript does not move positions.

![Alignment and verdict on one recording](/blog/assets/nova-benchmark/alignment.png)

Each request then gets one verdict:

- **rendered**: a tag of the requested class at the requested position
- **wrong class**: a tag of another class at the requested position
- **misplaced**: a tag of the requested class at another position
- **not rendered**: none of the above

Every listener tag left over after the verdict counts as an **unrequested sound**. If fewer than half of the requested words were spoken, the clip counts as not rendered whatever tags it carries. The Gemini verifier needs none of this: it returns the target tag's presence and position directly.

### The score

Laugh and chuckle are merged into one class, laughter∪, because the listeners disagree on the split of the same audio (more on that below). For system $s$, listener $d$, class $c \in \{\text{laughter}\cup, \text{sigh}\}$ and run $r$:

$$
\text{rendered}(s,d,c,r) = \frac{\#\{\text{class-}c\text{ requests with class }c\text{ heard at the requested position}\}}{\#\{\text{class-}c\text{ requests}\}}
$$

with 99 laughter∪ requests and 50 sigh requests per run. The table value is the mean over the three runs:

$$
R(s,d,c) = \tfrac{1}{3}\sum_{r=1}^{3} \text{rendered}(s,d,c,r)
$$

The score averages the two classes per listener, then averages the three listeners. A class the system has no tag for counts as 0, so a laughter-only system cannot score above 0.5:

$$
S(s,d) = \frac{R(s,d,\text{laughter}\cup) + R(s,d,\text{sigh})}{2}
$$

$$
\text{Score}(s) = \frac{S(s,\text{silk-ASR}) + S(s,\text{Gemini}) + S(s,\text{Scribe})}{3}
$$

Ties are broken by the smaller share of clips with unrequested sounds.

## Results

**Rendered at the requested word**, mean of three synthesis runs, per listener. Higher is better.

| System | silk-ASR laughter∪ | silk-ASR sigh | Gemini laughter∪ | Gemini sigh | Scribe laughter∪ | Scribe sigh | Score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Grok (ara) | 1.00 | **1.00** | **1.00** | 0.99 | **1.00** | 0.84 | **0.97** |
| Inworld TTS-2 (Ashley) | **1.00** | 0.99 | **1.00** | **1.00** | 0.98 | 0.68 | **0.94** |
| Rumik-OSS 1 (Ira) | 0.86 | 0.89 | 0.92 | 0.96 | 0.87 | 0.80 | **0.88** |
| Orpheus 3B (tara) | 0.52 | 0.95 | 0.81 | 0.99 | 0.67 | **0.93** | **0.81** |
| ElevenLabs v3 (Jessica) | 0.40 | 0.86 | 0.83 | 0.97 | 0.33 | 0.84 | **0.71** |
| Gemini 3.1 Flash TTS (Kore) | 0.70 | 0.71 | 0.67 | 0.51 | 0.81 | 0.59 | **0.66** |
| Cartesia Sonic 3.6 (Monica) | 0.99 | n/a | 1.00 | n/a | 1.00 | n/a | **0.50** |

The run-to-run standard deviation is at most 0.09 on every cell.

**Clips containing a sound nobody asked for.** Lower is better.

| System | silk-ASR | Gemini verifier | Scribe v2 |
| --- | ---: | ---: | ---: |
| Grok (ara) | 0.7% | 0.0% | 0.0% |
| Inworld TTS-2 (Ashley) | 0.0% | 0.2% | 0.0% |
| Rumik-OSS 1 (Ira) | 2.9% | 5.4% | 4.5% |
| Orpheus 3B (tara) | 0.0% | 10.5% | 0.4% |
| ElevenLabs v3 (Jessica) | 1.1% | 1.6% | 0.0% |
| Gemini 3.1 Flash TTS (Kore) | 19.0% | 26.2% | 21.5% |
| Cartesia Sonic 3.6 (Monica) | 3.0% | 0.0% | 0.0% |

![Clips containing an unrequested sound, per listener](/blog/assets/nova-benchmark/unrequested_sounds.png)

These are automatic judgments of the specified configurations. They are not human ratings and not a measure of speech quality.

### The listeners don't always agree

The three listeners agree on the order of the systems but not on the level, and on one system they tell different stories. ElevenLabs v3's laughter is credited at 0.40 by silk-ASR and 0.33 by Scribe v2, ElevenLabs' own transcription service, but at 0.83 by the Gemini verifier, which is told which tag to look for. The Gemini verifier also reports unrequested sighs in 10.5% of Orpheus clips that neither transcriber hears. We report every number per listener and treat the conditioned verifier as an upper bound. No score is adjusted.

They also disagree on laugh versus chuckle for the same audio. On Grok's laugh requests, silk-ASR hears 0.31 laugh and 0.99 chuckle, Scribe v2 hears 0.97 and 0.51, and the Gemini verifier hears 1.00 and 1.00. That is why the main table and the score merge the two into laughter∪.

## Reproduce it

All scoring inputs are committed in the repo, and one command rebuilds both tables from the 8,937 per-recording records with no network, credentials or audio:

```bash
python aggregate.py --check
```

The same scripts score a new system: synthesize the 149 prompts three times, run the listeners, and the tables print your system beside the published rows. The full rules, equations and a worked example are in [METHODOLOGY.md](https://github.com/ira-rumik/nova-bench/blob/main/METHODOLOGY.md).

NoVA v1 covers three tags in English, with one voice per system and three synthesis runs. These are the tags every benchmarked system exposes. The same protocol applies to any tag a system can be asked for, and we intend to extend the set.
