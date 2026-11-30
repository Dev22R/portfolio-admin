import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { Logo } from '@/components/Logo';
import { env } from '@/lib/env';
import { renderWithProviders } from './testUtils';

describe('Devendra Mukati Portfolio Admin Branding', () => {
  it('renders Logo in full, compact, and mark variants in both themes', () => {
    const { rerender } = renderWithProviders(<Logo variant="full" />);
    expect(screen.getByText('Devendra Mukati')).toBeInTheDocument();
    expect(screen.getByText('Portfolio Admin')).toBeInTheDocument();

    document.documentElement.classList.add('dark');
    rerender(<Logo variant="compact" />);
    expect(screen.getByText('DM Admin')).toBeInTheDocument();

    const { container } = renderWithProviders(<Logo variant="mark" />);
    expect(container.querySelector('svg')).toBeInTheDocument();
    document.documentElement.classList.remove('dark');
  });

  it('matches brand name in index.html title and manifest.json', () => {
    expect(env.siteName.length).toBeGreaterThan(0);

    const rootDir = process.cwd();
    const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
    expect(html).toContain('<title>Devendra Mukati Portfolio Admin</title>');
    expect(html).toContain('apple-touch-icon.png');
    expect(html).toContain('favicon.ico');

    const manifest = JSON.parse(
      fs.readFileSync(path.join(rootDir, 'public', 'manifest.json'), 'utf8')
    );
    expect(manifest.name).toBe('Devendra Mukati Portfolio Admin');
    expect(manifest.short_name).toBe('DM Admin');
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);
  });
});
