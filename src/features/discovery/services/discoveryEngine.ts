import { LifeListEntry, RecentSighting } from "@/types/domain";

export interface DiscoveryTarget extends RecentSighting {
  badge?: "NEW TARGET" | "RARE FIND CHALLENGE";
}

const isRare = (sighting: RecentSighting): boolean => {
  return Boolean(sighting.isNotable) || (sighting.rarityCode ?? 0) >= 3;
};

export const buildDiscoveryFeed = (
  sightings: RecentSighting[],
  lifeList: LifeListEntry[],
): DiscoveryTarget[] => {
  const seenCodes = new Set(lifeList.map((item) => item.speciesCode));
  const unseen = sightings.filter((sighting) => !seenCodes.has(sighting.speciesCode));

  const rareUnseen = unseen.filter(isRare).map((item) => ({ ...item, badge: "NEW TARGET" as const }));
  if (rareUnseen.length > 0) {
    const nonRareUnseen = unseen.filter((item) => !isRare(item));
    return [...rareUnseen, ...nonRareUnseen];
  }

  if (unseen.length > 0) {
    return unseen;
  }

  const challenge = [...sightings]
    .sort((a, b) => (a.howMany ?? Number.MAX_SAFE_INTEGER) - (b.howMany ?? Number.MAX_SAFE_INTEGER))
    .at(0);

  if (!challenge) {
    return [];
  }

  return [{ ...challenge, badge: "RARE FIND CHALLENGE" }];
};
