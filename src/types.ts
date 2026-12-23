export type ItemType = 'lost' | 'found';
export type ItemStatus = 'open' | 'returned' | 'hidden';
export type HoldingType = 'with_me' | 'submitted';

export const CATEGORIES = [
  'Electronics',
  'ID Card',
  'Keys',
  'Wallet',
  'Books',
  'Clothing',
  'Bag',
  'Other',
] as const;

export type CampusCategory = (typeof CATEGORIES)[number];

export const LOCATIONS = [
  'Main Library',
  'Canteen',
  'Academic Block',
  'Auditorium',
  'Parking Area',
  'Main Gate',
  'Hostel',
  'Sports Ground',
  'Other',
] as const;

export type CampusLocation = (typeof LOCATIONS)[number];

export const PAGE_SIZE = 10;
export const POLL_INTERVAL_MS = 30_000;
export const MAX_IMAGE_DIM = 800;
export const MAX_IMAGE_BASE64_LENGTH = 1_900_000; // safely below Code.gs 2,000,000 limit
export const SESSION_STUDENT_KEY = 'clf_student_id';

export interface ItemComment {
  id: string;
  name: string;
  text: string;
  createdAt: string;
}

export interface AdminComment extends ItemComment {
  studentId: string;
}

export interface Item {
  id: string;
  type: ItemType;
  title: string;
  category: string;
  description: string;
  location: string;
  date: string;
  name: string;
  email: string;
  phone: string;
  holding: HoldingType | '';
  place: string;
  department: string;
  photo: string;
  status: ItemStatus;
  createdAt: string;
  likes: number;
  liked: boolean;
  comments: ItemComment[];
}

export interface AdminItem extends Omit<Item, 'comments'> {
  studentId: string;
  flags: number;
  comments: AdminComment[];
}

export interface ApiResponse<TItems = Item[]> {
  ok: boolean;
  error?: string;
  items?: TItems;
  isAdmin?: boolean;
}

export interface CreateItemPayload {
  code: string;
  type: ItemType;
  title: string;
  category: string;
  description: string;
  location: string;
  date: string;
  name: string;
  email: string;
  phone: string;
  pin: string;
  image: string;
  holding?: HoldingType;
  place?: string;
  department?: string;
}

export interface NotifyPayload {
  id: string;
  name: string;
  email: string;
  text: string;
}

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastMessage {
  id: number;
  text: string;
  tone: ToastTone;
}

export interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
}

export interface PossibleMatch {
  item: Item;
  score: number;
}
