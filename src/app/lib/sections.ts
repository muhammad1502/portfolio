// Single source for in-page navigation, used by the global nav and the footer.
export const sections = [
  { id: 'about', label: 'About' },
  { id: 'featured', label: 'Featured' },
  { id: 'experience', label: 'Experience' },
  { id: 'cases', label: 'Case studies' },
  { id: 'projects', label: 'Projects' },
  { id: 'github', label: 'GitHub' },
  { id: 'skills', label: 'Skills' },
  { id: 'certifications', label: 'Certifications' },
  { id: 'contact', label: 'Contact' },
] as const;

export const RESUME_URL = '/resume.pdf';
export const RESUME_FILENAME = 'Muhammad-Abdullah-CV.pdf';
