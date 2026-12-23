import { Item, PossibleMatch } from '../types';

function tokenizeTitle(title: string): Set<string> {
  const words = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);
  return new Set(words);
}

/**
 * Possible matches: opposite type, same category, status open.
 * Score: +2 same location, +1 per shared title word.
 * Return top 3 with score > 0.
 */
export function findPossibleMatches(target: Item, allItems: Item[]): PossibleMatch[] {
  const targetType = target.type;
  const targetCategory = target.category.trim().toLowerCase();
  const targetLocation = target.location.trim().toLowerCase();
  const targetWords = tokenizeTitle(target.title);

  const scored: PossibleMatch[] = [];

  for (const candidate of allItems) {
    if (candidate.id === target.id) continue;
    if (candidate.status !== 'open') continue;
    if (candidate.type === targetType) continue;
    if (candidate.category.trim().toLowerCase() !== targetCategory) continue;

    let score = 0;
    if (
      targetLocation &&
      candidate.location.trim().toLowerCase() === targetLocation
    ) {
      score += 2;
    }

    const candidateWords = tokenizeTitle(candidate.title);
    for (const word of targetWords) {
      if (candidateWords.has(word)) {
        score += 1;
      }
    }

    if (score > 0) {
      scored.push({ item: candidate, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (
      new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime()
    );
  });

  return scored.slice(0, 3);
}
