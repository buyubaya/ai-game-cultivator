import { StartingElement, StartingElementMeta } from '../types/story';
import startingData from '../../cores/data/starting-elements.json';
import gameplayData from '../../cores/data/gameplay.json';

export const STARTING_ELEMENTS: Record<StartingElement, StartingElementMeta> =
  startingData.startingElements as Record<StartingElement, StartingElementMeta>;

export const LOCKED_CATEGORIES_INFO = startingData.lockedCategoriesInfo;

export const CULTIVATION_REALMS = gameplayData.cultivationRealms10;
