import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import InfoButton from '../InfoButton.jsx';

const renderButton = (onParentClick = vi.fn()) => {
  render(
    <div onClick={onParentClick}>
      <InfoButton label="Пояснение">Текст подсказки</InfoButton>
    </div>,
  );
  return { button: screen.getByRole('button', { name: 'Пояснение' }), onParentClick };
};

describe('InfoButton', () => {
  it('opens the tooltip on tap without bubbling to the parent', () => {
    const { button, onParentClick } = renderButton();
    expect(screen.queryByRole('tooltip')).toBeNull();

    fireEvent.click(button);

    expect(screen.getByRole('tooltip')).toHaveTextContent('Текст подсказки');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(onParentClick).not.toHaveBeenCalled();
  });

  it('closes on a second tap of the icon', () => {
    const { button } = renderButton();
    fireEvent.click(button);
    fireEvent.click(button);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('closes on a tap anywhere else, swallowing that tap', () => {
    const { button, onParentClick } = renderButton();
    fireEvent.click(button);
    fireEvent.click(screen.getByTestId('info-tooltip-backdrop'));
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(onParentClick).not.toHaveBeenCalled();
  });

  it('closes on a tap on the tooltip itself', () => {
    const { button } = renderButton();
    fireEvent.click(button);
    fireEvent.click(screen.getByRole('tooltip'));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('closes on scroll and on Escape', () => {
    const { button } = renderButton();
    fireEvent.click(button);
    fireEvent.scroll(window);
    expect(screen.queryByRole('tooltip')).toBeNull();

    fireEvent.click(button);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  describe('mouse hover', () => {
    const hover = (el, pointerType = 'mouse') => fireEvent.pointerEnter(el, { pointerType });
    const unhover = (el, pointerType = 'mouse') => fireEvent.pointerLeave(el, { pointerType });

    it('shows on mouse enter and hides on mouse leave, without a backdrop', () => {
      const { button } = renderButton();
      hover(button);
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
      expect(screen.queryByTestId('info-tooltip-backdrop')).toBeNull();

      unhover(button);
      expect(screen.queryByRole('tooltip')).toBeNull();
    });

    it('click while hovered pins it: mouse leave no longer hides it', () => {
      const { button } = renderButton();
      hover(button);
      fireEvent.click(button);
      unhover(button);

      expect(screen.getByRole('tooltip')).toBeInTheDocument();
      expect(screen.getByTestId('info-tooltip-backdrop')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('info-tooltip-backdrop'));
      expect(screen.queryByRole('tooltip')).toBeNull();
    });

    it('ignores touch pointer enter: a tap opens it pinned', () => {
      const { button } = renderButton();
      hover(button, 'touch');
      expect(screen.queryByRole('tooltip')).toBeNull();

      fireEvent.click(button);
      unhover(button, 'touch');
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
    });
  });
});
