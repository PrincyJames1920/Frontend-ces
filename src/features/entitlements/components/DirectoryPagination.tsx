import { Box, Pagination } from '@mui/material';

/**
 * Props for {@link DirectoryPagination}.
 */
export interface DirectoryPaginationProps {
  /** Zero-based active page index. */
  page: number;
  /** Total number of available pages. */
  totalPages: number;
  /** Invoked with the new zero-based page index. */
  onPageChange: (nextPage: number) => void;
}

/**
 * Right-aligned numbered pagination bar omitting verbose "Showing X-Y of Z" text (AC-038).
 */
export function DirectoryPagination({ page, totalPages, onPageChange }: DirectoryPaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const safePage = Math.max(0, Math.min(page, totalPages - 1));

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'flex-end',
        alignItems: 'center',
        px: 2,
        py: 1.5,
      }}
    >
      <Pagination
        count={totalPages}
        page={safePage + 1}
        onChange={(_, value) => onPageChange(value - 1)}
        shape="rounded"
        color="primary"
        aria-label="Entitlements pagination"
      />
    </Box>
  );
}
