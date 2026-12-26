---
title: "How we Post-trained silk muga 1 to adhere to global tones and emotions"
description: "A few months ago, we trained Silk-Muga-1, our Hindi–Hinglish–English code-switching text-to-speech (TTS) model, from scratch."
date: 2026-11-27
image: /blog/assets/silk-muga-1-emotion-post-training/00_cover_keyboard_to_waveforms.jpg
featured: true
hideLede: true
---

![Cover image: a keyboard dissolving into layered waveforms](/blog/assets/silk-muga-1-emotion-post-training/00_cover_keyboard_to_waveforms.jpg)

A few months ago, we trained **Silk-Muga-1**, our Hindi–Hinglish–English code-switching text-to-speech (TTS) model, from scratch. To give users control over delivery, we added six global style tags to the text vocabulary: [angry], [excited], [happy], [neutral], [sad], and [whisper].

At first glance SFT looked like a complete success. When we evaluated the model on standard emotional prompts, it delivered the requested emotion **94.6%** of the time. People listened to demos, nodded and moved on.

Then we tried typing sentences where the words themselves didn't leak the emotion ordinary lines like *"Kal subah meeting hai"* (There's a meeting tomorrow morning) or worse, sentences where the words actively disagreed with the tag like putting [angry] in front of *"I am so happy today."* Suddenly, adherence fell off a cliff. People rarely say *"I'm happy"* in genuine anger, so the SFT model would either default to happy, flatten out into neutral, or wobble unpredictably. On plain emotion-neutral text, [excited] worked **one time out of four (25%)**.

Closing that gap under production time pressure without hiring actors to record parallel scripts, and without leaning on external TTS models pulled me through speech emotion geometry, speech encoder probing, broken preference-pair schemes, bfloat16 rounding floors, and dual-transformer drift. In hindsight, the core idea feels almost obvious. and this turned into an empirical study across two coupled problems: *what speech representations actually encode paralinguistic emotion when words cannot help*, and *how to construct counterfactual preference pairs for a two-stage autoregressive speech model without drifting off-manifold*.

## 1. Foundations: What Even Is Emotion in Speech?

**The geometric view**

Treating emotions as six flat class IDs (0..5) makes both the TTS failure and the judge failure look arbitrary. Placing them in continuous **Valence–Arousal–Dominance** space reveals that generative models and discriminative encoders take opposite shortcuts around the exact same acoustic bottleneck.

![Valence–Arousal–Dominance space shown as a 3D cube, with emotions placed along the Arousal, Valence and Dominance axes](/blog/assets/silk-muga-1-emotion-post-training/vad_space_3d_cube.png)

### Valence, Arousal, and Dominance

Discrete emotion categories slice up a continuous physiological space classically parameterised along three axes (Russell 1980):

- **Arousal (Activation / Energy):** Physiological excitation from low-energy, slow, quiet delivery (sad, neutral) to loud, rapid, high-*F*0​ speech (angry, excited, happy).
- **Valence (Polarity):** Negative/aversive (angry, sad) versus positive/appetitive (happy, excited).
- **Dominance (Vocal Effort / Tension):** high in angry and excited, moderate in happy, low in sad.

(Strictly speaking, [whisper] is not an emotion at all therefore isolating it cleanly in acoustic space)

### The High-Arousal Collision Zone

Ask which of these axes is obvious in raw audio and which is hard to tell apart:

**Arousal dominates raw acoustics.** Fundamental frequency (*F*0​), RMS energy, and syllable rate separate low-arousal speech from high-arousal speech with minimal ambiguity.

**Valence in audio is subtle while valence in text is overt.** In Figure A [angry], [excited] and [happy] all inhabit the high-arousal band: loud, fast, wide pitch range. Distinguishing anger from excitement purely from the waveform depends on  voice-quality tension and fine prosodic contours. Distinguishing them from *text* (*"Main tumse naraaz hoon!"* vs. *"Yaar hum jeet gaye!"*) is trivial for any language model.

![Figure 1. A: the six tags in Valence–Arousal–Dominance space. B: SFT base tag adherence on emotion-loaded vs neutral text](/blog/assets/silk-muga-1-emotion-post-training/figure_1_vad_space_and_sft_tag_adherence.jpg)

*Figure 1. Left: Our six tags in Valence–Arousal–Dominance space; [angry], [excited], and [happy] crowd into the high-arousal band. Right: The same SFT TTS checkpoint evaluated on emotion-congruent text (94.6%) versus lexically neutral text (66.3%). Without lexical cues, [excited] drops 72.5 points.*

That single asymmetry creates two mirror-image cheats:

1. **Generative TTS models shortcut through lexical semantics:** Why bother learning a crisp causal link from the [angry] prefix token when the words in the training sentence already tell you the emotion almost every time?
1. **Speech emotion classifiers shortcut through arousal:** When fine-tuned end-to-end on noisy multi-speaker data, speech encoders learn to throw away fine-grained detail in their final layer and collapse onto a coarse **arousal meter** cleanly separating sad, neutral, and whisper, while mushing angry, happy, and excited together.

To align our TTS model, we had to defeat Cheat #2 first so we could build a trustworthy judge to defeat Cheat #1.

---

Our TTS is a **dual-autoregressive (Dual-AR) speech transformer** trained from scratch on Hindi, English, and Hinglish code-switching.

## 2. Why SFT Learnt to Ignore the Tag?

Two things in standard supervised training push the model into this shortcut.

**First, our SFT corpus wasn’t parallel.** Very few transcripts in our training set ever appeared under more than one emotion tag. Almost every emotional clip had its own unique sentence and naturally, angry clips tended to contain angry phrasing, sad clips contained sad phrasing and so on. In a *parallel* studio corpus (where an actor reads the exact same neutral script across all six emotions) maximum likelihood gets contrastive signal for free: identical words map to six wildly different audio targets, so the [emotion] token is forced to break the tie. In a non-parallel corpus, the text tokens already explain the delivery.

**Second, teacher-forced audio tokens coast on their own history.** During SFT, text and tag positions are masked out, and next-token cross-entropy loss is averaged equally over all 24×*T* audio tokens:

$$
\mathcal{L}_{\text{SFT}}(\theta) = -\frac{1}{24\,T}\sum_{t=1}^{T}\sum_{k=0}^{23} \log P_\theta\!\left(a_{t,k} \;\middle|\; \text{tag},\, \text{text},\, a_{\lt t},\, a_{t,\lt k}\right)
$$

Walk through what happens frame-by-frame when teacher-forcing a 6-second angry clip ([angry] Kal subah meeting hai):

- At **Frame 1** (*t*=1), causal audio history *a*<1​ is empty. On neutral text, checking [angry] at position 0 is the only way to start loud and tense.
- By **Frame 40** (~3 seconds in), teacher forcing feeds the *ground-truth angry audio* *a*1​…*a*39​ directly into the context window. To predict *a*40​, attention doesn’t need to check whether position 0 says [angry] frames *a*1​…*a*39​ in its context are *already* screaming in anger! Once the first ~2 seconds set the vocal register, every subsequent frame just continues the acoustic trajectory of the frames right before it.

(We later confirmed this causally at inference: zeroing out the [emotion] token’s keys and values across every layer after the first ~2 seconds changed adherence by 0.0%.) Averaged over thousands of RVQ tokens, over 90% of frames coast on past audio *a*<*t*​ leaving only a tiny gradient pushing the model to obey the prefix token at *t*=0.

> **So where do you get contrastive data?** Hiring bilingual Hinglish voice actors to record thousands of identical scripts cleanly across six emotions is painfully expensive and slow. Generating synthetic parallel data from commercial or open TTS models didn’t work either at the time we were building this a few months ago, external TTS models also failed to follow emotion tags reliably on neutral or contradictory Hinglish text (though controllable TTS has moved fast since). That left one option: **post-training preference optimization using our own model’s rollouts.**

Remember: our SFT base didn’t score 0% on neutral text rather it scored **66.3%** overall and even on its worst tag ([excited]) it succeeded **25%** of the time. Sample *K*=4 rollouts of a neutral sentence with [excited] and the chance of getting at least one genuinely excited take is 1−0.75⁴≈68% (and >95% on [angry] or [sad]). The capability was already inside the weights. we just needed an automated **judge** to catch when it succeeded and build contrastive preference pairs.

## 3. Building a Judge: Which Speech Encoder Hears Emotion?

**Why Emotion APIs and Multimodal LLMs Failed**

To filter thousands of TTS rollouts automatically, we needed a 6-way judge that could listen to a clip of our speaker and tell us which emotion actually came out. Before training our own, we tried every off-the-shelf shortcut on the table.

- **Off-the-shelf SER models faceplanted on Hinglish:** A popular multilingual SER checkpoint called angry speech of our Hinglish voice “angry” **0.2%** of the time (worse than rolling a six-sided die!) and labeled **80%** of neutral speech “happy.”
- **Hume’s Expression Measurement API was too fine-grained to map cleanly:** At the time, we tested Hume’s API but instead of clear coarse classification it returned continuous scores across **48 fine-grained vocal nuances** (*amusement, awkwardness, concentration, contemplation, distress…*) and trying to collapse 48 overlapping dimensions into one of our six tags proved brittle and ambiguous. *(Hume has since restructured its API lineup shutting down its EVI and Octave voice APIs while updating its Expression endpoints but for discrete 6-tag rollout filtering, uncalibrated 48-way traits weren’t usable.)*
- **Multimodal audio LLMs hallucinated:** Seeing people use general-purpose multimodal LLMs for emotion classification on code-switched Hinglish, no less honestly made me surprisedd. When I actually tested Gemini models at the time on our Hinglish clips they mostly hallucinated vocal traits or guessed emotion from the words. Still, for a few days I had a nagging doubt that maybe I just wasn’t prompting them right until Inworld AI’s CSO Igor Poletaev appeared on [Julia Turc’s YouTube channel](https://youtu.be/B48IB_ndEoc?t=860) right after she showed Hume benchmark numbers where audio-LLM correlation with humans on expressive acting sat **below 0.2**. When she asked him how much they trust LLMs to judge voice acting, he laughed: *“We don’t, hehe, we don’t. That’s the short answer… They hear things which don’t exist, and they don’t hear the things which are very clear to human ears.”*

So we set out to build our own judge combining open multi-speaker datasets  in-domain single-speaker clips and ambiguous Hinglish samples hand labelled alongside colleagues at our lab. i still remember for one week in afternoons i would just sit and hand label samples lol. Along the way, we ran a controlled SUPERB-style layer-probing study across major frozen speech encoders (emotion2vec+ large, Whisper large-v3, WavLM-Large, HuBERT-Large, EmbeddingGemma 2’s audio encoder plus handcrafted eGeMAPS features and a text-only transcript control). That study exposed two traps that completely shaped how we built the judge.

### Trap 1:

When we first probed all frozen encoders on unseen Hinglish utterances where each emotion had its own natural sentences, **Whisper large-v3 came out #1 at 0.974 Macro-F1**, beating HuBERT-Large (0.963), WavLM-Large (0.963), EmbeddingGemma 2 audio (0.961) and emotion2vec+ large (0.959). Look how tempting it would have been to crown Whisper our RL judge and move on!

Something smelled off: a **words-only text embedding control** reading the transcripts alone already scored **0.867 F1** on that split (and on conversational IEMOCAP, where words also leak emotion, Whisper jumped +5.5 points ahead of WavLM and HuBERT). Think about the exact job an RL judge has to do when you don’t have parallel studio recordings: you have to **train** the judge on real non-parallel clips (where angry clips contain angry words), and then **run** that trained judge on neutral-sentence TTS rollouts (where the exact same plain sentence is spoken in all six emotions).

When we took those *exact probes trained on real non-parallel clips* and tested them on clips of our voice speaking **the exact same neutral sentences across all six emotions** (where the text-only control dropped from 0.867 to **0.068**), every encoder lost 6–12 points from losing the word cue and crossing a real-to-TTS shiftand Whisper tumbled from **#1 (0.974) to #4 (0.858)** while EmbeddingGemma 2 (audio) (0.893) and emotion2vec+ large (0.890) tied at the top:

![Figure 3a. Probes trained on non-parallel speech: Whisper drops from #1 to #4 when words stop helping](/blog/assets/silk-muga-1-emotion-post-training/figure_3a_probe_transfer_whisper_drops.jpg)

*Figure 3a. Probes trained on real non-parallel Hinglish clips. Tested on held-out sentences where words still hint at emotion (grey), Whisper large-v3 ranks #1 (0.974). Tested on same-sentence clips across all six emotions where words cannot help (colored), Whisper drops to #4 (0.858) while EmbeddingGemma 2 (audio) and emotion2vec+ lead.*

The trap is that **Whisper’s upper ASR layers (17–32) carry *both* vocal tone and the spoken words on a silver platter.** When your judge’s training data is non-parallel, a linear probe given all 33 Whisper layers falls into the *exact same word shortcut our TTS  model fell into.* shifting its learned layer weights up to layers 30–32 to read the transcript! Look at Figure 3b as we allow that non-parallel-trained probe to see more of Whisper’s upper layers (moving left → right):

- **Grey line (climbs 0.954 → 0.974):** Tested where each emotion has different words, adding Whisper’s top layers boosts F1—because the probe leans on the words.
- **Red line (drops 0.944 → 0.858):** Tested on the exact same sentence across all six emotions, that word shortcut backfires (−8.6 pts)—whereas **capping Whisper at Layers 0–16 blocks the probe from reading words during training and jumps transfer right back up to 0.944!**

![Figure 3b. Why capping Whisper at layers 0–16 stops the probe from cheating via words](/blog/assets/silk-muga-1-emotion-post-training/figure_3b_whisper_layer_depth_sweep.jpg)

*Same non-parallel probe setup swept across Whisper encoder depth (left → right). Exposing Whisper’s upper ASR layers helps when test sentences contain emotional words (+2.0 pts, grey), and hurts when judging the same neutral sentence across all six emotions (−8.6 pts, red) unless you cap Whisper at Layers 0–16 (0.944).*

Since emotion2vec+ large is trained for speech emotion rather than transcription and already sat at the top on same-sentence clips without any layer chopping, we decided to build our judge on it. That immediately ran us into a second trap.

### Trap 2: The Last-Layer Arousal Funnel

When we first attached a classifier head to emotion2vec+’s default utterance output (its final layer), performance on our voice was mediocre: **0.650 Macro-F1** with nearest centroids and **0.843 UAR** with a trained MLP head.

Projecting those final-layer embeddings exposed Cheat #2 from Section 1 :

![Figure 4. Projections of default last-layer emotion2vec+ embeddings (PCA, t-SNE, UMAP, LDA)](/blog/assets/silk-muga-1-emotion-post-training/figure_4_last_layer_emotion2vec_projections.jpg)

*Figure 4. Projections of default last-layer emotion2vec+ embeddings. Look at the supervised LDA view on the far right: low-arousal neutral (grey), sad (blue), and unvoiced whisper (purple) form clean islands while all three high-arousal classes (angry, excited, happy) smash into a single overlapping funnel.*

Because emotion2vec+’s top readout was shaped on standard SER actor datasets, its final layer collapses an unfamiliar Hinglish voice onto a coarse arousal meter merging angry, excited, and happy! When we hooked all 12 transformer blocks in forward depth order instead of trusting the final layer, emotion separability peaked sharply in the middle of the network **at Layer 7** before collapsing at the top:

![Per-layer separability and the head's learned weights both peak at emotion2vec layer 7](/blog/assets/silk-muga-1-emotion-post-training/per_layer_separability_peaks_at_layer_7.jpg)

![emotion2vec+ embeddings, last layer (11) vs mid-network layer (7)](/blog/assets/silk-muga-1-emotion-post-training/last_layer_11_vs_mid_layer_7_embeddings.jpg)

*Look at the bottom row: happy vs. excited is heavily tangled at the final layer (0.742 linear separability) and pulls cleanly apart at Layer 7 (0.947).*

Training a full MLP head  with **learnable softmax weights over all 12 frozen layers** and balancing batches by *audio hours per class* rather than clip count pushed 6-way UAR on held-out sentences of our voice from 0.843 to **0.984** (recall ≥0.97 on every single class, including happy vs. excited). Now we finally had a judge sharp enough to filter generated rollouts.

## 4. From Intra-Tag Ranking to cross-emotion contrastive pairs

**Why Best-of-*K* Within One Tag Fails**

Once you have a base TTS model and an emotion scorer, what is the most obvious way to build preference pairs? Take a prompt like [happy] Kal meeting hai sample *K* audio rollouts from the base model,score all *K*, pick the highest-scoring rollout as **chosen**  and pick the lowest-scoring rollout as **rejected**.

Two mechanisms killed it:

1. **Double-counting correlated pause penalties:** Early on, to stop the model from inserting awkward mid-sentence pauses, we combined emotion score with two pause metrics **gaps_per_sec** and **silence_fraction** at “equal” 1/3 weights. Except **gaps_per_sec** and **silence_fraction** correlate at *r* =+0.851! That meant our “balanced” rule was secretly 2/3 anti-pause and 1/3 emotion. Worse, expressive speech naturally pauses more than flat speech so penalizing pauses outvoted emotional delivery two to one. One run literally converged to **0.000 pauses per second on every emotion**: breathless speed-reading.
1. **Ranking within one tag optimizes scorer quirks, not tag obedience:** Even when we stripped out pacing completely and ranked purely on emotion margin within the same [emotion] request, [happy] still collapsed. Why? Because when both chosen​ and rejcted are conditioned on the *exact same prompt* [happy] x, the two rollouts mostly differ by random sampling noise so pushing every prompt toward whichever acoustic region yields the fattest raw scorer margin, rather than teaching the model what changing [happy] to [angry] is supposed to do.

> **The core distinction** Ranking rollouts of *one* request teaches the model to produce audio the scorer likes in general. Contrasting rollouts *across switched tags on the exact same text* teaches the model to obey the control token.

![Intra-tag best-of-K vs tag-switched counterfactual pairing](/blog/assets/silk-muga-1-emotion-post-training/intra_tag_best_of_k_vs_tag_switched_pairs.png)

*Instead of ranking noisy takes of a single tag, we render each neutral sentence under all six tags  use our layer-weighted judge to verify both sides, and pair a verified target-emotion take against a verified off-target take of the exact same sentence.*

- **Write clean, emotion-neutral lines:** Fresh sentences containing zero emotional words spanning Romanized Hinglish, code-mixed script and pure Devanagari.
- **Roll out all 6 tags:** Sample multiple takes per tag for every sentence from the SFT base, saving both .wav audio (for the judge) and exact RVQ token tensors (for training).
- **Verify *both* sides with the judge:** Remember, the SFT model ignores its tag a third of the time! If you assume a clip generated under [neutral] came out neutral when it accidentally came out angry and put it on the rejected side of an [angry] pair, you poison the gradient. So our layer-weighted judge had to confirm requested == produced on both sides.
- **Switch the prompt tag:** For prompt *x* =[angry] Kal subah meeting hai, **chosen**  is the verified angry rendition of that line and **rejected**  is a verified rendition of *that exact same line* generated under a different tag (say, [sad]) evaluated under the target prompt *x*.

Look at what cancels out inside every pair: speaker identity, words, phoneme sequence, and topic are identical on both sides. The *only* difference between chosen and rejected is how the line is delivered relative to the [emotion] token at position 0.

To keep the training signal balanced so the model wouldn’t develop a bias against any single style, we gave all six emotions an equal number of chosen pairs (at most one pair per sentence emotion combination) and **round-robin rotated which off-target emotion served as the rejected clip** so every emotion appeared roughly equally on both the chosen and rejected sides.

## 5. Dual-AR Drift & DPO vs. IPO

Off-Manifold Drift in Coupled Decoders

First, notice which codebooks have to enter the log-probability ratio. A tempting shortcut in a Dual-AR speech model is to score only the Slow Backbone’s first codebook c_0 but emotion is readable across the entire RVQ stack: a simple token-histogram probe on generated clips peaks at c_1 (96.5%), reaches 87.3% on c_0 alone and still recovers the emotion 40.8% of the time even in the very last residual codebook (against a 16.7% chance floor). Because emotional delivery is spread across the stack rather than isolated in c_0, for prompt x and a rollout y of T frames we sum log-probability ratios across all 24 codebooks and normalize by total token count (24T) so clip length doesn’t bias the gradient:

$$
r_\theta(x, y) = \frac{1}{24\,T} \sum_{t=1}^{T}\sum_{k=0}^{23} \log \frac{\pi_\theta(c_{t,k} \mid x, c_{<t}, c_{t,<k})}{\pi_{\text{ref}}(c_{t,k} \mid x, c_{<t}, c_{t,<k})}, \qquad h_\theta = r_\theta(x, y_w) - r_\theta(x, y_l)
$$

Standard DPO minimizes the log-sigmoid loss over the reward margin, giving a monotonically negative margin gradient:

$$
\mathcal{L}_{\text{DPO}}(\theta) = -\log \sigma(\beta h_\theta), \qquad \frac{\partial \mathcal{L}_{\text{DPO}}}{\partial h_\theta} = -\beta\bigl(1 - \sigma(\beta h_\theta)\bigr)
$$

Because the sigmoid σ(z) stays strictly below 1 for every finite input, that gradient never hits zero at any finite margin. As Azar et al. (2023) showed when introducing IPO, when preference pairs are clean and separable as verified angry vs sad audio pairs are, the theoretical minimum of unanchored DPO sits at  +∞. Without heavy KL regularization or early stopping, DPO keeps shoving the policy away from the reference model long after the classification boundary is solved.

![Figure 8. Why DPO runs away on clean audio pairs and why IPO stops cleanly](/blog/assets/silk-muga-1-emotion-post-training/figure_8_dpo_vs_ipo_loss.jpg)

*Figure 8. On clean, separable audio pairs, DPO’s −log σ(βh) slopes downward forever with no finite bottom, whereas IPO’s quadratic bowl (h − 0.5)² stops cleanly at the target margin h\* = 0.5 and pulls back any overshoot.*

In a coupled Dual-AR speech model, runaway DPO margins break audio quality fast. Remember, the RVQ codec itself is strictly frozen what sits upstream is the handoff where the Slow Backbone passes its frame hidden state h_t to the Fast Depth Transformer to render residual acoustic tokens c_1 … c_23. In our early DPO runs (even after lowering the learning rate), as the margin raced past 11 trying to crush rejected clips to zero probability, the backbone drifted far enough from initialization that h_t pushed the coupled handoff off-manifold emitting corrupted residual tokens that decoded as audible static.

Switching from DPO to Identity Preference Optimization  while letting the Depth Transformer co-adapt at a gentler learning rate than the backbone made training rock-solid. IPO replaces the unbounded log-sigmoid with a squared loss around a finite target margin:

$$
\mathcal{L}_{\text{IPO}}(\theta) = \left(h_\theta - \frac{1}{2\tau}\right)^2, \qquad \frac{\partial \mathcal{L}_{\text{IPO}}}{\partial h_\theta} = 2\!\left(h_\theta - \frac{1}{2\tau}\right)
$$

At τ = 1.0 (target margin 0.5), the gradient vanishes right at the target gap and reverses sign if the margin overshoots keeping weight drift tiny and audio completely clean.

## 6. Results

<video controls preload="metadata" playsinline poster="/blog/assets/silk-muga-1-emotion-post-training/results_demo_same_sentence_four_tags_preview.jpg">
  <source src="/blog/assets/silk-muga-1-emotion-post-training/results_demo_same_sentence_four_tags.mp4" type="video/mp4">
</video>


Training IPO on our balanced tag-switched pairs converged in minutes and nudged the model weights by less than 0.05% in relative L2 distance. When we evaluated the checkpoint on a held-out set of unseen emotion-neutral sentences across all six tags, adherence climbed from 66.3% to 96.3%, with [excited] jumping from 25% to 100%.

![Results: pre-RL vs post-RL classifier adherence on unseen neutral text, across tags and across scripts](/blog/assets/silk-muga-1-emotion-post-training/results_pre_vs_post_rl_adherence.jpg)

Before shipping, we checked the model with a real blind human A/B test, judge-free signal-processing checks and our own ears:

- **Blind human A/B test (~89% win rate):** Across matched unseen neutral-text pairs evaluated blind by human listeners alongside manual checks for speaker identity and naturalness listeners preferred the post-RL clip roughly **89%** of the time over the SFT base.
- **Intelligibility and voice identity held steady (5.8% → 5.9% WER):** Buying expression didn’t slur the words. Transcription word-error rate on unseen Hinglish utterances moved by just +0.1 points overall ([sad] actually *improved* by 3.6 points thanks to fewer stalls) and ECAPA speaker similarity stayed well inside the natural variation of real recordings of our speaker across emotions.

**Mixing in-batch SFT replay + a calm-vs-overacted axis:** Pure preference optimization on emotion margins has a classic failure mode if you push it further: the policy learns *“more intense = better,”* turning expressive tags theatrical while neutral delivery decays. Instead of running preference optimization in isolation (or tacking SFT onto a separate stage) the cleaner setup keeps a **slice of original SFT data + a CE/KL anchor to the base distribution inside every preference batch** and adds a **grounded/neutral vs. overacted** pair axis on identical text so over-the-top acting gets penalized alongside flat delivery.

in hindsight looking back at this pipeline  a few months later, there are few places where our formulation was a blunt instrument and where I’d design the next iteration differently.
