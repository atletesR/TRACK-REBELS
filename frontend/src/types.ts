export type TabType = 'home' | 'events' | 'communities' | 'profile' | 'admin';

export interface SportsEvent {
  id: string;
  title: string;
  date: string;
  location: string;
  description: string;
  price?: string;
  image: string;
  isFeatured?: boolean;
  featuredBadge?: string;
  isInscribed?: boolean;
  attendeesCount?: string;
  attendeeAvatars?: string[];
  spotsBadge?: string;
}

export interface CommunityChallenge {
  id: string;
  title: string;
  organizer: string;
  level: 'PRINCIPIANTE' | 'INTERMEDIO' | 'AVANZADO';
  currentProgress?: number;
  maxProgress?: number;
  unit?: string;
  reward?: string;
  activeParticipants?: number;
  isAccepted: boolean;
  avatar?: string;
  isCustomLogo?: boolean;
}

export interface NewsItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'ATLETISMO' | 'ENTRENAMIENTO' | 'NUTRICIÓN';
  categoryColor: string;
  image: string;
}

export interface PostItem {
  id: string;
  author: string;
  avatar: string;
  community: string;
  timeAgo: string;
  content: string;
  image?: string;
  likes: number;
  comments: number;
  isLiked?: boolean;
  isSaved?: boolean;
}

export interface Coach {
  id: string;
  name: string;
  specialty: string;
  rating: number;
  experienceYears: number;
  image: string;
  isFeatured?: boolean;
  isVerified?: boolean;
  disciplines: string[];
  bio?: string;
}

export interface CoachApplication {
  id: string;
  applicantId: number;
  name: string;
  email: string;
  specialty: string;
  experienceYears: number;
  disciplines: string[];
  bio?: string;
  evidenceFileName: string;
  evidenceContentType: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  submittedAt: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  level: string;
  durationWeeks: number;
  sessionsPerWeek: number;
  price: number;
  image: string;
  coach: Pick<Coach, 'id' | 'name' | 'specialty' | 'rating' | 'image'>;
  enrollmentId?: string;
  progressPercent?: number;
  user?: { id: number; name: string; email: string };
}

export interface AccountUser {
  id: number;
  name: string;
  email: string;
  role: 'USER' | 'COACH' | 'ADMIN';
  coachId?: string;
}

export interface CourseMessage {
  id: string;
  text?: string;
  senderId: number;
  senderName: string;
  senderRole: 'USER' | 'COACH';
  createdAt: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentUrl?: string;
}

export interface CommunityGroup {
  id: string;
  name: string;
  discipline: string;
  membersCount: string;
  image: string;
  isMember?: boolean;
  hasUnread?: boolean;
}

export interface AdminCommunity extends CommunityGroup {
  description?: string;
  location?: string;
  level?: string;
  type?: string;
  visibility?: string;
}

export interface UserGoal {
  id: string;
  title: string;
  category: string;
  percentage: number;
  color: 'blue' | 'orange';
}
