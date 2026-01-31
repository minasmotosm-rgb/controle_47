
import React from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const Logo: React.FC<LogoProps> = ({ className = '', size = 'md' }) => {
  const sizes = {
    sm: 'h-8',
    md: 'h-12',
    lg: 'h-24',
    xl: 'h-40'
  };

  return (
    <div className={`flex items-center justify-center ${sizes[size]} ${className}`}>
      <svg
        viewBox="0 0 400 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-auto drop-shadow-lg"
      >
        {/* Estilização da Asa Honda (Wing) */}
        <g transform="translate(10, 10)">
          <path
            d="M0 60C0 60 40 5 120 0C100 15 85 45 80 75C100 65 130 60 160 70C130 80 90 95 60 100C40 100 0 90 0 60Z"
            fill="#E30613"
          />
          <path
            d="M20 55C40 40 70 30 100 32C85 40 75 55 72 70C85 62 105 60 125 65C100 75 70 85 50 88C35 88 20 80 20 55Z"
            fill="white"
            opacity="0.3"
          />
        </g>
        
        {/* Texto C47RL com tipografia automotiva */}
        <g transform="translate(170, 85)">
          {/* Sombra de profundidade para o texto */}
          <text
            x="0"
            y="0"
            fontFamily="'Inter', sans-serif"
            fontSize="82"
            fontWeight="900"
            fill="#B20510"
            letterSpacing="-4"
            style={{ fontStyle: 'italic' }}
          >
            C47RL
          </text>
          
          {/* Texto Principal */}
          <text
            x="-4"
            y="-4"
            fontFamily="'Inter', sans-serif"
            fontSize="82"
            fontWeight="900"
            fill="#E30613"
            letterSpacing="-4"
            style={{ fontStyle: 'italic' }}
          >
            C<tspan fill="#111827">47</tspan>RL
          </text>
        </g>
        
        {/* Detalhe de linha de performance inferior */}
        <rect x="175" y="95" width="200" height="6" rx="3" fill="#E30613" />
      </svg>
    </div>
  );
};

export default Logo;
