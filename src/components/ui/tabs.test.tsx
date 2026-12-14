import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Tabs } from './tabs';

const items = [
  { key: 'bookings', label: 'Bookings', badge: '6' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'expenses', label: 'Expenses' },
];

describe('Tabs', () => {
  it('marks the active tab as selected', () => {
    render(<Tabs items={items} active="revenue" onChange={vi.fn()} />);
    expect(screen.getByRole('tab', { name: /Revenue/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /Bookings/ })).toHaveAttribute('aria-selected', 'false');
  });

  it('emits the key on click', () => {
    const onChange = vi.fn();
    render(<Tabs items={items} active="bookings" onChange={onChange} />);
    fireEvent.click(screen.getByRole('tab', { name: /Expenses/ }));
    expect(onChange).toHaveBeenCalledWith('expenses');
  });

  it('supports Arrow, Home and End keyboard navigation', () => {
    const onChange = vi.fn();
    render(<Tabs items={items} active="bookings" onChange={onChange} />);
    const first = screen.getByRole('tab', { name: /Bookings/ });

    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('revenue');
    fireEvent.keyDown(first, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith('expenses');
    fireEvent.keyDown(first, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith('bookings');
    fireEvent.keyDown(first, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('expenses');
  });

  it('renders a badge and uses the pill variant by default', () => {
    render(<Tabs items={items} active="bookings" onChange={vi.fn()} />);
    expect(screen.getByRole('tab', { name: /Bookings/ })).toHaveClass('bg-rose');
    expect(screen.getByText('6')).toBeInTheDocument();
  });
});
