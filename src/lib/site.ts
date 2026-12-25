export const site = {
  name: 'Epoch Notes',
  author: 'Aman Anand',
  description:
    'Aman Anand trains speech models at Rumik AI and writes about deep learning, deriving the math and rebuilding ideas from scratch.',
};

export const links = [
  { label: 'GitHub', href: 'https://github.com/NeuralNoble' },
  { label: 'X', href: 'https://x.com/NeuralWarlock' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/aman-anand-10b51320b/' },
  { label: 'Email', href: 'mailto:amananand1618@gmail.com' },
];

export const resume =
  'https://drive.google.com/file/d/1Ayas_XU3wuED2tkXwbdQnpaExunZOrQw/view?usp=sharing';

export const jobs = [
  {
    company: 'Rumik AI', href: 'https://rumik.ai/', role: 'AI Research Engineer', period: 'Mar 2026 – now',
    summary: 'Training Silk Muga 1, a text-to-speech model for English, Hindi and Hinglish.',
    points: [
      'Trained Silk Muga 1 from scratch: a production text-to-speech model for English, Hindi and code-mixed Hinglish that can switch script mid-sentence. I own the whole pipeline, from data collection and curation through pretraining, supervised fine-tuning and preference optimization (DPO).',
      'Built inline control over emotion, tone and non-verbal sounds into the model, so tags such as `[happy]`, `<laugh>`, `<sigh>` and `<chuckle>` steer the delivery straight from the text.',
      'Fine-tuned Whisper to write those tags into its transcripts and to handle romanized Hinglish, then used it to label the raw audio the model was trained on.',
      'Developed a non-verbal sound detection model that tags those events in the training corpus.',
      'Silk Muga 1 runs in production and has generated more than 20,000 hours of speech.',
    ],
  },
  {
    company: 'Vedantu', href: 'https://www.vedantu.com/', role: 'AI Engineer Intern', period: 'Jun – Aug 2025',
    summary: 'Grading handwritten worksheets from a single phone photo.',
    points: [
      'Designed and shipped a product that grades a child’s handwritten worksheet from one uploaded photo, reaching 97% evaluation accuracy, on par with or better than human teachers.',
      'Built the image preprocessing (aspect-ratio correction, distortion removal, cropping) that made grading reliable on noisy phone photos.',
      'Produced question-wise analytics and teacher-style annotations, delivered to parents as knowledge-gap reports.',
      'Built video pipelines that generate a tailored explanation for each wrong answer and power a doubt-solving system, so fewer doubts reach human teachers.',
    ],
  },
  {
    company: 'VideoVerse', href: 'https://vverse.ai/', role: 'Machine Learning Engineer Intern', period: 'Aug – Dec 2024',
    summary: 'Finding sports highlights with natural-language search.',
    points: [
      'Built an end-to-end platform that finds highlight clips (sixes, goals, catches, key moments) across thousands of sports videos from a plain-language query.',
      'Designed hybrid search over ASR transcripts and metadata, combining vector similarity with keywords.',
      'Improved ranking by picking out entities such as player and league from the query and using them to boost and filter results.',
      'Load-tested the services and removed a redundant pipeline stage to cut response time.',
    ],
  },
  {
    company: 'BigVision', href: undefined, role: 'Computer Vision Intern', period: 'Jul – Aug 2024',
    summary: 'Reading QR codes and prices from product photos, with DoorDash.',
    points: [
      'Trained a blur classifier for DoorDash that flags unreadable QR codes in product images before they reach later processing.',
      'Extracted product prices from packaging and shelf images, which had been entered by hand.',
    ],
  },
];
