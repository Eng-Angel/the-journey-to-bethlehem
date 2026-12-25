"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./icons";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  icon?: IconName;
  children: React.ReactNode;
  className?: string;
}

/** Ornate wood-framed dialog with backdrop, Escape-to-close and focus ring. */
export function Modal({
  open,
  onClose,
  title,
  icon,
  children,
  className,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <button
            type="button"
            aria-label="إغلاق"
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-midnight/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className={cn(
              "panel-wood relative z-10 flex max-h-[86vh] w-full max-w-lg flex-col overflow-hidden",
              className
            )}
          >
            <div className="flex items-center justify-between gap-3 border-b border-warm-gold/25 px-5 py-4">
              <div className="flex items-center gap-2.5">
                {icon ? (
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-warm-gold/45 bg-midnight/50 text-warm-gold">
                    <Icon name={icon} className="h-4.5 w-4.5" />
                  </span>
                ) : null}
                <h2 className="font-display text-xl font-bold text-candlelight">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-warm-gold/30 text-candlelight/80 transition hover:border-warm-gold hover:text-candlelight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-gold"
              >
                <Icon name="x" className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-5">{children}</div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
