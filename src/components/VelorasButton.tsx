import React from 'react';
import { VELORAS_ICONS } from '../data/velorasData';

type ButtonVariant = 'nav-button' | 'style-02' | 'style-03';

interface VelorasButtonProps {
  label: string;
  variant: ButtonVariant;
  href?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export function VelorasButton({
  label,
  variant,
  href = '#contact',
  onClick,
}: VelorasButtonProps) {
  if (variant === 'nav-button') {
    return (
      <a
        data-wf--button--variant="nav-button"
        href={href}
        onClick={onClick}
        className="button w-variant-031e50b0-174e-214b-66e9-e61e6b69688c w-inline-block"
      >
        <div className="button-content w-variant-031e50b0-174e-214b-66e9-e61e6b69688c">
          <p className="button-text w-variant-031e50b0-174e-214b-66e9-e61e6b69688c">
            {label}
          </p>
          <div className="button-icon-box">
            <img
              loading="lazy"
              src={VELORAS_ICONS.navButtonArrow}
              alt=""
              className="button-normal-icon"
            />
            <img
              loading="lazy"
              src={VELORAS_ICONS.navButtonArrow}
              alt=""
              className="button-hover-icon"
            />
          </div>
        </div>
      </a>
    );
  }

  if (variant === 'style-03') {
    return (
      <a
        data-wf--button--variant="style-03"
        href={href}
        onClick={onClick}
        className="button w-variant-b2c025e3-d91c-20f2-203a-a1b61db49e0a w-inline-block"
      >
        <div className="button-content w-variant-b2c025e3-d91c-20f2-203a-a1b61db49e0a">
          <p className="button-text w-variant-b2c025e3-d91c-20f2-203a-a1b61db49e0a">
            {label}
          </p>
          <div className="button-icon-box">
            <img
              loading="lazy"
              src={VELORAS_ICONS.heroArrow}
              alt=""
              className="button-normal-icon"
            />
            <img
              loading="lazy"
              src={VELORAS_ICONS.heroArrow}
              alt=""
              className="button-hover-icon"
            />
          </div>
        </div>
      </a>
    );
  }

  return (
    <a
      data-wf--button--variant="style-02"
      href={href}
      onClick={onClick}
      className="button w-variant-d7cc3001-e4d6-135d-ddf7-c64320701af6 w-inline-block"
    >
      <div className="button-content">
        <p className="button-text w-variant-d7cc3001-e4d6-135d-ddf7-c64320701af6">
          {label}
        </p>
        <div className="button-icon-box">
          <img
            loading="lazy"
            src={VELORAS_ICONS.buttonArrowBlue}
            alt=""
            className="button-normal-icon"
          />
          <img
            loading="lazy"
            src={VELORAS_ICONS.buttonArrowBlue}
            alt=""
            className="button-hover-icon"
          />
        </div>
      </div>
    </a>
  );
}
