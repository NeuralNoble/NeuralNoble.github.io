---
title: "Encoder Free models and the bitter lesson"
description: "I keep seeing Sutton's bitter lesson play out again and again across modality interfaces."
date: 2026-06-14
image: /blog/assets/encoder-free-models-and-the-bitter-lesson/00_cover_the_bitter_lesson_rich_sutton.jpg
featured: true
hideLede: true
---

![Cover image: The Bitter Lesson, Rich Sutton, March 13, 2019](/blog/assets/encoder-free-models-and-the-bitter-lesson/00_cover_the_bitter_lesson_rich_sutton.jpg)

I keep seeing Sutton's bitter lesson play out again and again across modality interfaces. The same thing keeps happening we hand design some structure to get data into a model, an encoder or a codec or some special front end, and then as models and training setups get bigger more of that input-side structure starts getting stripped down and we feed the model something closer to the original signal.  Gemma 4 12b is one recent example of this and thinking machines' 276b interaction model is an even cleaner one because it was built around encoder free early fusion from the start. I want to walk through why  i think this keeps happening.

The high level version is this. The structure never really disappears it just seems to move elsewhere. It moves out of the architecture you design by hand and into the model that learns from scale. So the input gets simpler while the model itself gets bigger and more general. That is the basic pattern.

### Why it keeps happening?

When you don't have much data or compute, hand-designed structure is genuinely useful. A good prior makes up for the data you don't have. CNN locality, mel's log-frequency warping, a codec's learned compression, these all tell the model "this is how the signal is shaped, you don't have to figure it out yourself." That's a real head start when data is scarce.

But when compute gets large, that same prior turns into a ceiling . Now the model can learn the structure from data better than you designed it and your hand coded front end is just a constraint it has to work around. So the thing that helped you early starts hurting you later . That's the bitter lesson and it shows up in modality after modality.

Images are the clearest case. We started with plain dense nets, then noticed images have structure a dense net throws away, so we built CNNs to bake in locality. Then ViT came along and looked like it threw all of that out by just slicing the image into patches. But a 16×16 patch embedding is literally a convolution with stride 16. ViT didn't drop convolution, it kept one thin conv stem and deleted the deep conv hierarchy, and let attention do the heavy lifting instead. hMLP is the same kind of thin, patch-local stem, just a few lightweight layers per patch instead of a deep encoder. The pattern isn't "simpler" it's a dumb input surface with a large, general interior.

Audio went the same way: mel spectrograms, then CNNs on top, then neural codecs to get discrete tokens and now people are circling back to much simpler feature/token interfaces like dMel.

### What's happening now

Gemma 4 12B  is a concrete recent example, though i don’t mean this as a claim about the whole gemma 4 family. Normally you would run each input through its own dedicated encoder first, a vision encoder for images and an audio encoder for speech, each a sizeable network, before anything reaches the language model. Gemma drops almost all of that. Audio is projected straight in with no encoder at all, and images go through a tiny single-layer embedder instead of a full vision encoder.

![Traditional double-encoder pipeline vs Gemma 4 12B direct-projection pipeline](/blog/assets/encoder-free-models-and-the-bitter-lesson/traditional_vs_gemma4_12b_pipeline.jpg)

*the audio encoder is gone, and the vision encoder shrinks to a 35M one-layer embedder.*

Thinking Machines' interaction model is the same idea taken even further, because it's designed around this from scratch instead of trimmed down later. They call it encoder-free early fusion: audio in as dMel with a light embedding, images as patches, everything trained together from scratch, no separate speech model and no separate text-to-speech. They cite the bitter lesson directly, and they make the point sharper, the little hand-built component that detects when you have stopped talking is dumber than the model itself, so scaling the model just outpaces it.

![Thinking Machines interaction model: text tokens, 40x40 image patches via hMLP, audio as dMel into a Transformer, with unembedding and flow heads for output](/blog/assets/encoder-free-models-and-the-bitter-lesson/thinking_machines_interaction_model_architecture.jpg)

### But generation is a different problem

Here's the part I find most interesting and it's where the pattern needs a caveat. There's a split hiding under the word "audio" and it's the reason the codec era wasn't actually a wrong turn.

Codecs were driven by generation. If you want a model to generate audio autoregressively, you need discrete tokens, and codecs gave you tokens plus compression for free. The swing back to mel happened mostly because for understanding you never needed to reconstruct the audio in the first place. You just need features, and plain mel or a direct projection is simpler and works fine. Reading a signal and producing one are not the same problem.

You can actually see this split inside the interaction model. The encoder is gone on the input side, but it still uses a dedicated flow head to generate the audio. Reading is cheap: lightly transform or project the signal, then let the shared model do the work. Producing is expensive: you have to synthesize a waveform that actually sounds right. So the input got simple while the output kept its own specialized decoders.

### Wrapping up

So the pattern is pretty consistent, at least directionally. as compute grows, more hand designed input-side structure can get stripped down and more of that structure can be learned by the model instead. The input surface keeps getting dumber and the model keeps getting bigger and more general. We have now watched it happen for images and for the input side of audio.

The open question is whether the output side goes the same way. The input encoder can clearly be deleted. Can the decoder be deleted too, could you eventually just predict the raw representation directly and drop the generation head? Or is synthesis the one place where designed structure genuinely earns its keep and stays?

I don't have a clean answer. My intuition is that the input side always simplifies first and generation is the last thing holding on to designed structure. But the bitter lesson has a pretty good track record and I have learned not to bet against it too confidently.

To be clear i’m not claiming encoders are dead or that encoder-free wins on every axis today. this is more of an observation about the direction things seem to be moving as models get larger and training gets more end to end, some input-side structure that used to live in separate encoders/front ends can move into the main model itself.

This post was just to plant the idea. I will probably do a deeper post later on the actual representations: dMel, patch embeddings and flow heads.
