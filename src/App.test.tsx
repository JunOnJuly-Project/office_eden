import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('App', () => {
  it('대시보드를 첫 화면으로 렌더링한다', () => {
    render(<App />)

    expect(screen.getByRole('main', { name: /Office Eden dashboard/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Office Eden' })).toBeInTheDocument()
    expect(screen.getByLabelText('Pixel Field')).toBeInTheDocument()
    expect(screen.getByText('World Chronicle')).toBeInTheDocument()
    expect(screen.getByText('Activity Log')).toBeInTheDocument()
  })
})
