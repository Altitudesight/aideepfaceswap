
import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  size: number;
  color: string;
  speedX: number;
  speedY: number;
  element: HTMLDivElement;
}

const colors = ['#3A60F8', '#8257FF', '#FF62DC'];

export const ParticleBackground = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const requestRef = useRef<number>();

  const createParticle = (): Particle => {
    // Create particle element
    const element = document.createElement('div');
    element.classList.add('particle');
    
    // Random size between 3 and 8
    const size = Math.random() * 5 + 3;
    element.style.width = `${size}px`;
    element.style.height = `${size}px`;
    
    // Random position
    const x = Math.random() * window.innerWidth;
    const y = Math.random() * window.innerHeight;
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
    
    // Random color
    const color = colors[Math.floor(Math.random() * colors.length)];
    element.style.backgroundColor = color;
    element.style.borderRadius = '50%';
    
    // Random speed
    const speedX = Math.random() * 1 - 0.5;
    const speedY = Math.random() * 1 - 0.5;
    
    // Set animation duration
    const duration = Math.random() * 60 + 30;
    element.style.setProperty('--move-x', `${speedX * 200}px`);
    element.style.setProperty('--move-y', `${speedY * 200}px`);
    element.style.animationDuration = `${duration}s`;
    
    // Append to container
    containerRef.current?.appendChild(element);
    
    return {
      x,
      y,
      size,
      color,
      speedX,
      speedY,
      element
    };
  };

  useEffect(() => {
    // Create particles
    if (containerRef.current) {
      const isMobile = window.innerWidth < 768;
      const particleCount = isMobile ? 10 : Math.min(Math.floor(window.innerWidth / 40), 20); // Reduced particles
      for (let i = 0; i < particleCount; i++) {
        particlesRef.current.push(createParticle());
      }
    }

    return () => {
      // Cleanup particles on unmount
      particlesRef.current.forEach(particle => {
        particle.element.remove();
      });
      particlesRef.current = [];
      
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, []);

  return <div ref={containerRef} className="fixed inset-0 z-0 pointer-events-none" />;
};

export default ParticleBackground;

