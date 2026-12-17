import { describe, expect, test, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App';
import Pagination from '../components/Pagination';
import { formatRwf } from '../utils/format';

describe('FreshMart V2 Frontend Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    global.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        headers: { get: () => 'application/json' },
        json: () =>
          Promise.resolve({
            branches: [
              { id: 1, code: 'V2-KGL-KH', name: 'FreshMart Kigali Heights' },
              { id: 2, code: 'V2-KGL-KM', name: 'FreshMart Kimironko' },
              { id: 3, code: 'V2-KGL-NB', name: 'FreshMart Nyabugogo' },
            ],
          }),
      })
    );
  });

  test('formatRwf formats Rwandan Franc amounts clearly', () => {
    expect(formatRwf(1500)).toBe('RWF 1,500');
    expect(formatRwf(0)).toBe('RWF 0');
  });

  test('renders V2 Staff Sign In screen without public self-registration', async () => {
    render(<App />);
    expect(await screen.findByText('FreshMart V2')).toBeInTheDocument();
    expect(screen.getByText('Staff Sign In')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Register Staff' })).not.toBeInTheDocument();
    expect(screen.getByText('password123')).toBeInTheDocument();
  });

  test('Pagination renders item range, disables Prev on page 1, and switches pages', () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();

    render(
      <Pagination
        totalItems={48}
        currentPage={1}
        pageSize={12}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        pageSizeOptions={[12, 24, 36]}
        itemLabel="items"
      />
    );

    expect(screen.getByText('Showing 1–12 of 48 items')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Prev/i })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    fireEvent.change(screen.getByLabelText('Rows per page for items'), { target: { value: '24' } });
    expect(onPageSizeChange).toHaveBeenCalledWith(24);
  });
});
