'use client';

import React from 'react';
import { useAccessibility } from '@/components/providers/accessibility-provider';
import {bionicReadingFragments} from '@/lib/bionic-reading-text';

interface BionicTextProps {
  text: string;
  className?: string;
  as?: React.ElementType;
}

/**
 * BionicText: Bilişsel odaklanmayı artıran okuma desteği.
 * JSX namespace hatasını önlemek için React.ElementType kullanıldı.
 */
export function BionicText({ text, className = '', as: Component = 'span' }: BionicTextProps) {
  const { bionicReading } = useAccessibility();

  if (!bionicReading) {
    return <Component className={className}>{text}</Component>;
  }

  const fragments=bionicReadingFragments(text).map(({emphasized,rest},idx)=>(
    <React.Fragment key={idx}>
      {emphasized&&<strong className="font-extrabold">{emphasized}</strong>}{rest}
    </React.Fragment>
  ));
  return <Component className={className}>{fragments}</Component>;
}
