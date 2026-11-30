import { createTheme } from '@mui/material/styles';

/** Map colours. Always shown together with a text and an icon, never alone. */
export const cellColors = {
  free: { background: '#E6F4EA', text: '#1E7B34', border: '#1E7B34' },
  occupied: { background: '#FDECEA', text: '#B3261E', border: '#B3261E' },
  transfer: { background: '#E8F0FB', text: '#1F5FAF', border: '#1F5FAF' },
} as const;

/**
 * The map's green is too close to its red for people with red-green colour blindness. That is
 * fine where every cell has a text, but not where the parts of a bar touch. This lighter green
 * was checked with a colour-vision simulation.
 */
export const chartColors = { occupied: '#B3261E', free: '#2E9E4F' } as const;

export const theme = createTheme({
  palette: {
    primary: { main: '#1F5FAF' },
    success: { main: cellColors.free.text },
    error: { main: cellColors.occupied.text },
    background: { default: '#F4F6F8' },
  },
  shape: { borderRadius: 8 },
  typography: {
    // Fonts already on the device, so nothing is downloaded from another site.
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    h1: { fontSize: '1.5rem', fontWeight: 600 },
    h2: { fontSize: '1.15rem', fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButtonBase: {
      // The ripple is decoration, but it also marks keyboard focus, so replace it.
      defaultProps: { disableRipple: true },
      styleOverrides: {
        root: {
          // Browsers give buttons their own font unless told otherwise.
          fontFamily: 'inherit',
          '&.Mui-focusVisible': { outline: '3px solid #1F5FAF', outlineOffset: 2 },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          // The bar is blue too, so the outline has to be white there.
          '& .MuiButtonBase-root.Mui-focusVisible': { outlineColor: '#FFFFFF' },
        },
      },
    },
    // No decorative animation: these open and close at once.
    MuiDrawer: { defaultProps: { transitionDuration: 0 } },
    MuiDialog: { defaultProps: { transitionDuration: 0 } },
    MuiSnackbar: { defaultProps: { transitionDuration: 0 } },
    MuiSkeleton: { defaultProps: { animation: false } },
  },
});
