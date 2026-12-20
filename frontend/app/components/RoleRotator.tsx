'use client';

import { useState, useEffect, useMemo } from 'react';
import type { CategoryRead, SkillRead } from '../page';

const ROLES = ['Student', "Engineer", "Researcher"];

interface RoleRotatorProps {
  skills: SkillRead[];
  categories: CategoryRead[];
}

export default function RoleRotator({ skills, categories }: RoleRotatorProps) {
  const [currentRoleIndex, setCurrentRoleIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const sorted_skills = useMemo(() => {
    return skills.slice().sort((a, b) => a.name.localeCompare(b.name));
  }, [skills]);
  const skillsByCategory = useMemo(() => {
    const map = new Map<number, SkillRead[]>();
    sorted_skills.forEach(skill => {
      if (!skill.category_id) return;
      if (!map.has(skill.category_id)) {
        map.set(skill.category_id, []);
      }
      map.get(skill.category_id)!.push(skill);
    });
    return map;
  }, [sorted_skills]);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const interval = setInterval(() => {
      if (!hovered && !motion.matches) {
        setCurrentRoleIndex((prev) => (prev + 1) % ROLES.length);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [hovered]);
  const currentRole = ROLES[currentRoleIndex];

  return (
    <div className="roles hidden sm:block" onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)} onFocus={() => setHovered(true)} onBlur={() => setHovered(false)}>
      <div className="role-switch">
        {ROLES.map((role, index) => (
          <button key={role} aria-pressed={index === currentRoleIndex}
            onMouseEnter={() => setCurrentRoleIndex(index)} onClick={() => setCurrentRoleIndex(index)}>
            {role}
          </button>
        ))}
      </div>
      <div className="role-info" key={currentRole}>
        {currentRole === 'Student' && (
          <div className="w-full text-slate-700">
            <p>BSc Computer Science - University of Massachusetts Amherst (2024 - 2028)</p>
            <p className="mt-2">
              Relevant course work: Object Oriented Programming, Data Structures and Algorithms, C, Multivariate Calculus, Linear Algebra, Computer Systems, Discrete Math, Statistics, Hardware Computing, Database, Distributed Systems, Machine Learning, Simulation, Programming Methodology
            </p>
          </div>
        )}

        {currentRole === 'Engineer' && (
          <div className="w-full">
            {categories.map(cat => (
              <div key={cat.id} className='flex flex-wrap items-center gap-2 mb-2'>
                <span className="px-2 py-1 text-red-800 font-semibold text-sm">
                  {cat.name}
                </span>
                <div className="flex flex-wrap gap-2">
                  {(skillsByCategory.get(cat.id) || []).map(skill => (
                    <span
                      key={skill.id}
                      className="px-2 py-1 bg-slate-100 text-sm"
                    >
                      {skill.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {currentRole === 'Researcher' && (
          <div className="w-full text-slate-700">
            <p>Robotics Research: Dynamic and Autonomous Robotic Systems Lab @UMass Amherst</p>
            <p>Quantum Information: Krastanov Lab @UMass Amherst</p>
          </div>
        )}
      </div>
    </div>
  );
}
