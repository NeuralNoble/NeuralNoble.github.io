export const site = {
  name: 'Epoch Notes',
  author: 'Aman Anand',
  description:
    'Aman Anand trains speech models at Rumik AI and writes about deep learning from first principles.',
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
    period: 'Mar 2026 – now', role: 'AI Research Engineer', company: 'Rumik AI', href: 'https://rumik.ai/',
    summary: 'Trained Silk Muga 1 from scratch, an expressive text-to-speech model for English, Hindi and Hinglish, from data curation through pretraining, SFT and DPO. In production, with more than 20,000 hours of speech generated.',
  },
  {
    period: 'Jun – Aug 2025', role: 'AI Engineer Intern', company: 'Vedantu', href: 'https://www.vedantu.com/',
    summary: 'Shipped grading of handwritten worksheets from a single phone photo, at 97% accuracy against teachers, plus personalised explanation videos for wrong answers.',
  },
  {
    period: 'Aug – Dec 2024', role: 'ML Engineer Intern', company: 'VideoVerse', href: 'https://vverse.ai/',
    summary: 'Built natural-language search for sports highlights, with hybrid vector and keyword retrieval and entity-aware ranking.',
  },
  {
    period: 'Jul – Aug 2024', role: 'Computer Vision Intern', company: 'BigVision', href: undefined,
    summary: 'Trained a blur classifier for DoorDash QR-code images and extracted prices from product photos.',
  },
];

export const projects = [
  {
    name: 'truearrow', href: 'https://github.com/NeuralNoble/truearrow', image: '/projects/truearrow.png',
    summary: 'A command-line harness that lets a coding agent draw how a codebase works, as small linked pictures whose arrows are checked against the code.',
  },
  {
    name: 'companion-env', href: 'https://github.com/NeuralNoble/companion-env', image: '/projects/companion-env.png',
    summary: 'A reinforcement-learning environment for LLM agents that run errands for one person.',
  },
];
