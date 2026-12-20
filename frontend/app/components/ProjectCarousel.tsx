"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import ProjectCard from "./ProjectCard";
import { ProjectRead } from "../page"


interface ProjectCarouselProps {
  projects: ProjectRead[];
  autoplayInterval?: number;
  featured?: boolean;
}

export default function ProjectCarousel({ projects, autoplayInterval = 5000, featured = false }: ProjectCarouselProps) {
  const reduced = useReducedMotion();
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState(1); // 1 for next page (to the right)
  const [itemsPerPage, setItemsPerPage] = useState(3);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 640) {
        setItemsPerPage(1); // mobile
      } else if (window.innerWidth < 1024) {
        setItemsPerPage(2); // tablet
      } else {
        setItemsPerPage(3); // desktop
      }
    };

    handleResize(); // Set initial itemsPerPage based on current window size
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const totalPages = Math.ceil(projects.length / itemsPerPage);
  const hasProjects = totalPages > 0;
  const currentPage = Math.min(page, Math.max(0, totalPages - 1));
  const startIdx = currentPage * itemsPerPage;
  const visibleProjects = projects.slice(startIdx, startIdx + itemsPerPage);

  const handleNext = useCallback(() => {
    if (!hasProjects) return;
    setDirection(1);
    setPage((prev) => (prev + 1) % totalPages);
  }, [hasProjects, totalPages]);
  
  const handlePrev = () => {
    if (!hasProjects) return;
    setDirection(0);
    setPage((prev) => (prev - 1 + totalPages) % totalPages);
  }

  // Keep the countdown running, but queue at most one advance while reading.
  const hovering = useRef(false);
  const focused = useRef(false);
  const pending = useRef(false);
  const advanceIfReady = useCallback(() => {
    if (!pending.current || hovering.current || focused.current) return;
    pending.current = false;
    handleNext();
  }, [handleNext]);

  useEffect(() => {
    if (reduced || totalPages <= 1) return;
    const timer = window.setTimeout(() => {
      pending.current = true;
      advanceIfReady();
    }, autoplayInterval);
    return () => {
      window.clearTimeout(timer);
      pending.current = false;
    };
  }, [page, totalPages, autoplayInterval, advanceIfReady, reduced]);

  if (!hasProjects) {
    return (
      <div className="rounded-xl border border-white/20 bg-white/10 p-6 text-center text-sm text-white/90">
        No projects to show yet.
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Project cards */}
      <div
        className="overflow-hidden -mx-2 px-2 py-4"
        onPointerEnter={event => { hovering.current = event.pointerType !== "touch"; }}
        onPointerLeave={() => { hovering.current = false; advanceIfReady(); }}
        onFocus={() => { focused.current = true; }}
        onBlur={event => {
          focused.current = event.currentTarget.contains(event.relatedTarget);
          advanceIfReady();
        }}
      >
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={page}
            // swiping left and right have different animations
            custom={direction}
            variants={{
              enter: (dir: number) => ({
                x: dir === 1 ? 100 : -100, // enter from the right if next, vice versa
                opacity: 0,
              }),
              center: {
                x: 0,
                opacity: 1,
              },
              exit: (dir: number) => ({
                x: dir === 1 ? -100 : 100, // move to the left if next, vice versa
                opacity: 0,
              })
            }}

            // drag/swipe motion
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.5}
            onDragEnd={(e, { offset, velocity }) => {
              const swipe = Math.abs(offset.x) * velocity.x;

              if (swipe < -1000) handleNext();   // swiped left
              if (swipe > 1000) handlePrev();    // swiped right
            }}

            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: reduced ? 0 : 0.25 }}
            className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          >
            {visibleProjects.map((project, idx) => (
              <ProjectCard key={idx} {...project} featured={featured} />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation buttons - below the cards */}
      <div hidden={totalPages <= 1} className="flex justify-center items-center gap-4 mt-2">
        <button
          onClick={handlePrev}
          aria-label="Previous page"
          className="carousel-arrow"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-arrow-left-icon lucide-arrow-left"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
        </button>

        {/* Pagination dots with active progress bar */}
        <div className="flex justify-center space-x-2 items-center">
          {Array.from({ length: totalPages }).map((_, i) => {
            const isActive = i === currentPage;

            return (
              <button
                key={i}
                onClick={() => setPage(i)}
                aria-label={`Page ${i + 1}`}
                aria-current={isActive ? "page" : undefined}
                className="relative h-8 flex items-center justify-center"
              >
                {/* Inactive dot */}
                {!isActive && (
                  <div className="h-1 w-3 bg-white/50" />
                )}

                {/* Active progress bar */}
                {isActive && (
                  <div className="h-1 w-8 bg-white/50 overflow-hidden">
                    <motion.div
                      key={page}  // restart animation every page change
                      initial={{ width: 0 }}
                      animate={{ width: "100%" }}
                      transition={{ duration: reduced ? 0 : autoplayInterval / 1000, ease: "linear" }}
                      className="h-full bg-white"
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <button
          onClick={handleNext}
          aria-label="Next page"
          className="carousel-arrow"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-arrow-right-icon lucide-arrow-right"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </button>
      </div>
    </div>
  );
}
