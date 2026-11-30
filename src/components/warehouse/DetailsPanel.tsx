import CloseIcon from '@mui/icons-material/Close';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import type { Location } from '../../api/types';
import { LocationDetails } from './LocationDetails';

const NAME = 'Location details';

interface DetailsPanelProps {
  location: Location | undefined;
  onClose: () => void;
}

/** Beside the map on wide screens, a drawer from the bottom on narrow ones. */
export function DetailsPanel({ location, onClose }: DetailsPanelProps) {
  // noSsr: measure before the first drawing, so the wrong version never flashes up.
  const isWide = useMediaQuery(useTheme().breakpoints.up('md'), { noSsr: true });

  if (isWide) {
    return (
      <Paper component="section" aria-label={NAME} sx={{ p: 2, alignSelf: 'start' }}>
        {location ? (
          <LocationDetails location={location} />
        ) : (
          <Typography sx={{ color: 'text.secondary' }}>
            Select a location to see its details.
          </Typography>
        )}
      </Paper>
    );
  }

  return (
    <Drawer
      anchor="bottom"
      open={location !== undefined}
      onClose={onClose}
      slotProps={{
        paper: {
          role: 'dialog',
          'aria-modal': true,
          'aria-label': NAME,
          sx: { p: 2, maxHeight: '80vh', borderTopLeftRadius: 12, borderTopRightRadius: 12 },
        },
      }}
    >
      <IconButton
        aria-label="Close details"
        onClick={onClose}
        sx={{ position: 'absolute', top: 8, right: 8 }}
      >
        <CloseIcon />
      </IconButton>
      {location && <LocationDetails location={location} />}
    </Drawer>
  );
}
