import type { OccupancyDay } from '../../api/types';

/** Where a day's value in the history comes from. */
export const SOURCE_LABELS: Record<OccupancyDay['source'], string> = {
  RECORDED: 'Recorded',
  SAMPLE: 'Sample',
  CARRIED: 'No change',
};
