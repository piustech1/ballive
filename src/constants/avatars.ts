import { ImageSourcePropType, ImageStyle } from 'react-native';
import {
  User,
  Flame,
  Trophy,
  Crown,
  Shield,
  Zap,
  Sparkles,
  Star,
  LucideIcon,
} from 'lucide-react-native';

export interface ProfileAvatarOption {
  id: string;
  label: string;
  defaultBg: string;
  icon: LucideIcon;
  source?: ImageSourcePropType;
  /** True for waist-up portrait cutouts (220x280) so circular crop matches chest-up square cutouts */
  isPortraitBust?: boolean;
}

export const AVATAR_COLORS: string[] = [
  '#F59E0B', // Golden Amber
  '#38BDF8', // Sky Pitch Blue
  '#EF4444', // Crimson Striker
  '#EC4899', // Magenta Glow
  '#1D4ED8', // Royal Blue
  '#7650F6', // BALLIVE Violet
  '#10B981', // Turf Emerald
  '#F1F5F9', // Classic Silver
];

export const PROFILE_AVATARS: ProfileAvatarOption[] = [
  // ── Page 1 (3x4 Grid — 12 Football Superstars) ──
  {
    id: 'ronaldo',
    label: 'C. Ronaldo',
    defaultBg: '#F59E0B',
    icon: Flame,
    source: require('../../assets/images/avatars/ronaldo.png'),
  },
  {
    id: 'haaland',
    label: 'Haaland',
    defaultBg: '#38BDF8',
    icon: Zap,
    source: require('../../assets/images/avatars/haaland.png'),
  },
  {
    id: 'modric',
    label: 'Modric',
    defaultBg: '#F1F5F9',
    icon: Crown,
    source: require('../../assets/images/avatars/modric.png'),
  },
  {
    id: 'messi',
    label: 'Messi',
    defaultBg: '#EC4899',
    icon: Sparkles,
    source: require('../../assets/images/avatars/messi.png'),
  },
  {
    id: 'vitinha',
    label: 'Vitinha',
    defaultBg: '#1D4ED8',
    icon: Star,
    source: require('../../assets/images/avatars/vitinha.png'),
  },
  {
    id: 'goretzka',
    label: 'Goretzka',
    defaultBg: '#DC2626',
    icon: Shield,
    source: require('../../assets/images/avatars/goretzka.png'),
  },
  {
    id: 'bellingham',
    label: 'Bellingham',
    defaultBg: '#8B5CF6',
    icon: Star,
    source: require('../../assets/images/avatars/bellingham.png'),
  },
  {
    id: 'salah',
    label: 'M. Salah',
    defaultBg: '#EF4444',
    icon: Flame,
    source: require('../../assets/images/avatars/salah.png'),
    isPortraitBust: true,
  },
  {
    id: 'joao_felix',
    label: 'Joao Felix',
    defaultBg: '#0EA5E9',
    icon: Sparkles,
    source: require('../../assets/images/avatars/joao_felix.png'),
  },
  {
    id: 'mbappe',
    label: 'Mbappe',
    defaultBg: '#7650F6',
    icon: Trophy,
    source: require('../../assets/images/avatars/mbappe.png'),
  },
  {
    id: 'vinicius',
    label: 'Vini Jr.',
    defaultBg: '#EAB308',
    icon: Zap,
    source: require('../../assets/images/avatars/vinicius.png'),
  },
  {
    id: 'yamal',
    label: 'L. Yamal',
    defaultBg: '#2563EB',
    icon: Sparkles,
    source: require('../../assets/images/avatars/yamal.png'),
  },

  // ── Page 2 (Premier League Icons) ──
  {
    id: 'saka',
    label: 'Saka',
    defaultBg: '#E11D48',
    icon: Flame,
    source: require('../../assets/images/avatars/saka.png'),
    isPortraitBust: true,
  },
  {
    id: 'palmer',
    label: 'C. Palmer',
    defaultBg: '#0284C7',
    icon: Sparkles,
    source: require('../../assets/images/avatars/palmer.png'),
    isPortraitBust: true,
  },
  {
    id: 'van_dijk',
    label: 'Van Dijk',
    defaultBg: '#10B981',
    icon: Shield,
    source: require('../../assets/images/avatars/van_dijk.png'),
    isPortraitBust: true,
  },
  {
    id: 'gyokeres',
    label: 'V. Gyökeres',
    defaultBg: '#EF4444',
    icon: Flame,
    source: require('../../assets/images/avatars/gyokeres.png'),
  },
  {
    id: 'amad_diallo',
    label: 'Amad Diallo',
    defaultBg: '#DC2626',
    icon: Zap,
    source: require('../../assets/images/avatars/amad_diallo.png'),
  },
  {
    id: 'onana',
    label: 'A. Onana',
    defaultBg: '#F59E0B',
    icon: Shield,
    source: require('../../assets/images/avatars/onana.png'),
  },
  {
    id: 'joao_pedro',
    label: 'João Pedro',
    defaultBg: '#0EA5E9',
    icon: Sparkles,
    source: require('../../assets/images/avatars/joao_pedro.png'),
  },
  {
    id: 'gibbs_white',
    label: 'Gibbs-White',
    defaultBg: '#E11D48',
    icon: Star,
    source: require('../../assets/images/avatars/gibbs_white.png'),
  },
  {
    id: 'nico_paz',
    label: 'Nico Paz',
    defaultBg: '#2563EB',
    icon: Sparkles,
    source: require('../../assets/images/avatars/nico_paz.png'),
  },
  {
    id: 'cubarsi',
    label: 'Pau Cubarsí',
    defaultBg: '#7650F6',
    icon: Shield,
    source: require('../../assets/images/avatars/cubarsi.png'),
  },
  {
    id: 'bruno_fernandes',
    label: 'B. Fernandes',
    defaultBg: '#B91C1C',
    icon: Crown,
    source: require('../../assets/images/avatars/bruno_fernandes.png'),
  },
  {
    id: 'alisson',
    label: 'Alisson B.',
    defaultBg: '#10B981',
    icon: Shield,
    source: require('../../assets/images/avatars/alisson.png'),
  },
];

const LEGACY_AVATAR_MAP: Record<string, string> = {
  striker: 'ronaldo',
  playmaker: 'messi',
  captain: 'modric',
  keeper: 'van_dijk',
  mvp: 'mbappe',
  legend: 'bellingham',
  wingback: 'vinicius',
  classic: 'haaland',
  ronaldo: 'ronaldo',
  haaland: 'haaland',
  modric: 'modric',
  messi: 'messi',
  vitinha: 'vitinha',
  goretzka: 'goretzka',
  bellingham: 'bellingham',
  salah: 'salah',
  joao_felix: 'joao_felix',
  mbappe: 'mbappe',
  vinicius: 'vinicius',
  yamal: 'yamal',
  saka: 'saka',
  palmer: 'palmer',
  van_dijk: 'van_dijk',
  gyokeres: 'gyokeres',
  amad_diallo: 'amad_diallo',
  onana: 'onana',
  joao_pedro: 'joao_pedro',
  gibbs_white: 'gibbs_white',
  nico_paz: 'nico_paz',
  cubarsi: 'cubarsi',
  bruno_fernandes: 'bruno_fernandes',
  alisson: 'alisson',
};

export function resolveProfileAvatar(avatarId?: string | null): ProfileAvatarOption {
  const clean = (avatarId || '').trim().toLowerCase();
  const mappedId = LEGACY_AVATAR_MAP[clean] || clean;
  return PROFILE_AVATARS.find(a => a.id === mappedId) || PROFILE_AVATARS[0];
}

/**
 * Computes consistent chest-up framing inside circular masks regardless of cutout aspect ratio.
 */
export function getAvatarImageStyle(option: ProfileAvatarOption): ImageStyle {
  if (option.isPortraitBust) {
    return {
      position: 'absolute',
      width: '96%',
      height: '124%',
      top: '3%',
      alignSelf: 'center',
    };
  }
  return {
    position: 'absolute',
    width: '96%',
    height: '96%',
    bottom: -1,
    alignSelf: 'center',
  };
}

export const AVATAR_FALLBACK_ICON: LucideIcon = User;
