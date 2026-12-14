export interface ProfileData {
  name: string;
  initials: string;
  title: { pt: string; en: string };
  email: string;
  phone: string;
  whatsappNumber: string;
  github: string;
  linkedin: string;
  resumeUrl: string | null;
  showRawContact: boolean;
}

export const PROFILE_DATA: ProfileData = {
  name: 'Gustavo Vieira',
  initials: 'GV',
  title: {
    pt: 'Desenvolvedor Backend Java',
    en: 'Java Backend Developer',
  },
  email: 'joao.g138@gmail.com',
  phone: '5581987666079',
  whatsappNumber: '5581987666079',
  github: 'https://github.com/GustavoV138',
  linkedin: 'https://linkedin.com/in/gustavo-vs',
  resumeUrl: 'https://drive.google.com/file/d/1onp9tPY1XasuRwRgfPmI4UDJ3lAG3be1/view?usp=sharing',
  showRawContact: false,
};
