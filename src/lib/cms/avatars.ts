/**
 * Category-aware & Gender-aware Default Avatars & Silhouettes
 * Ensures each institutional category uses its distinct visual asset and proper gender representation.
 */

export type AvatarCategory = 'doctor' | 'management' | 'facility' | 'badge' | 'general'
export type Gender = 'male' | 'female' | 'other'

const FEMALE_NAME_REGEX =
  /(?:^|\b)(?:mrs|ms|miss|lady|dr\.?\s*(?:uzma|fatima|aisha|ayesha|madiha|raffia|amna|mariam|maryam|sadia|saba|saima|fakhra|bushra|noshaba|zarqa|farhat|rabia|rabeea|shazia|nighat|samina|tahira|sobia|shifa|lubna|sehar|maimoona|arooba|beenish|amara|naima|farukh|farzana|fouzia|fauzia|shaista|shaiza|tayaba|tayyaba|sidra|umaira|zohra|nahid|nida|qurat|kiran|farah|farha|hina|javaria|naila|mudassira|nazish|nabila|humaira|sajida|rukhsana|saleha|madeeha|ruwaida|afia|shehzadi|kanwal|jabeen|shaheen))|(?:مسمات|محترمہ|ڈاکٹر\s*(?:عظمیٰ|مریحہ|مریم|عائشہ|فاطمہ|مدیحہ|رافعہ|صبیحہ|نائلہ|فوزیہ|ناہید))/i

export function isFemaleName(name?: string | null): boolean {
  if (!name) return false
  return FEMALE_NAME_REGEX.test(name)
}

export function getCategoryDefaultAvatar({
  category = 'general',
  gender,
  name,
}: {
  category?: AvatarCategory
  gender?: Gender | string
  name?: string | null
}): string {
  const isFemale = gender === 'female' || isFemaleName(name)

  if (category === 'management') {
    return isFemale
      ? '/media/management/management-silhouette-female.webp'
      : '/media/management/management-silhouette.webp'
  }

  if (category === 'doctor') {
    return isFemale
      ? '/media/doctors/portraits-normalized/female-demi.webp'
      : '/media/doctors/portraits-normalized/male-demi.webp'
  }

  if (category === 'facility') {
    return '/media/gallery/raazi-hospital-main-entry.webp'
  }

  if (category === 'badge') {
    return '/media/branding/alkhidmat-raazi-hospital-logo.webp'
  }

  return isFemale
    ? '/media/doctors/portraits-normalized/female-demi.webp'
    : '/media/doctors/portraits-normalized/male-demi.webp'
}
