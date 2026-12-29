"use client";

import { Person } from "@/types";
import { getAvatarBg } from "@/utils/styleHelprs";
import Image from "next/image";
import { useMemberListView } from "@/context/MemberListContext";
import DefaultAvatar from "./DefaultAvatar";
import { HeartHandshake, Plus } from "lucide-react";

interface FamilyNodeCardProps {
  person: Person;
  role?: string; // e.g., "Chồng", "Vợ"
  note?: string | null;
  onClickCard?: () => void;
  onClickName?: (e: React.MouseEvent) => void;
  isRingVisible?: boolean;
  isPlusVisible?: boolean;
  isHighlighted?: boolean;
  level: number;
}

export default function FamilyNodeCard({
  person,
  onClickCard,
  onClickName,
  isRingVisible = false,
  isPlusVisible = false,
  isHighlighted = false,
}: FamilyNodeCardProps) {
  const { showAvatar, setMemberModalId } = useMemberListView();

  const isDeceased = person.is_deceased;

  const content = (
    <div
      onClick={onClickCard}
        className={`
        group min-h-11 pt-2.5 pb-4 px-1.5 flex flex-col items-center justify-start transition-all duration-300 hover:-translate-y-0.5 rounded-2xl relative h-full
        ${isDeceased ? "grayscale-[0.4] opacity-80" : ""}
        ${showAvatar ? "w-24 sm:w-28 bg-surface hover:shadow-soft-hover" : "px-3"}
        ${isHighlighted ? "ring-4 ring-amber-400 bg-amber-50" : ""}
      `}
    >
      {isRingVisible && (
        <div
          className={`
            absolute top-[18%] -left-2.5 sm:-left-3 size-5 sm:size-6 rounded-full z-20 flex items-center justify-center text-[10px] sm:text-sm font-medium text-stone-500
            ${showAvatar ? "shadow-sm bg-white border border-stone-200/70" : ""}
          `}
        >
          <HeartHandshake aria-hidden="true" className="size-3.5" />
        </div>
      )}
      {isPlusVisible && (
        <div
          className={`
            absolute top-[18%] -left-2.5 sm:-left-3 size-5 sm:size-6 rounded-full z-20 flex items-center justify-center text-[10px] sm:text-sm font-medium text-stone-500
            ${showAvatar ? "shadow-sm bg-white border border-stone-200/70" : ""}
          `}
        >
          <Plus aria-hidden="true" className="size-3.5" />
        </div>
      )}

      {/* 1. Avatar */}
      {showAvatar && (
        <div className="relative z-10 mb-1.5 sm:mb-2">
          <div
            className={`
              h-11 w-11 sm:h-12 sm:w-12 md:h-14 md:w-14 rounded-full flex items-center justify-center text-xs md:text-sm text-white overflow-hidden shrink-0 shadow-md ring-2 ring-white transition-transform duration-300 group-hover:scale-105
              ${getAvatarBg(person.gender)}
            `}
          >
            {person.avatar_url ? (
              <Image
                unoptimized
                src={person.avatar_url}
                alt={person.full_name}
                className="w-full h-full object-cover"
                width={64}
                height={64}
              />
            ) : (
              <DefaultAvatar gender={person.gender} size={64} />
            )}
          </div>
        </div>
      )}

      {/* 2. Gender Icon + Name */}
      <div className="flex flex-col items-center justify-center gap-0.5 w-full px-0.5 sm:px-1 relative z-10">
        <div
          className={`
            text-xs sm:text-[13px] font-bold text-center leading-snug transition-colors cursor-pointer
            ${onClickName ? "text-stone-800 group-hover:text-amber-700 hover:underline" : "text-stone-800 group-hover:text-amber-800"}
          `}
          title={person.full_name}
          onClick={(e) => {
            if (onClickName) {
              e.stopPropagation();
              e.preventDefault();
              onClickName(e);
            }
          }}
        >
          {showAvatar
            ? person.full_name
            : person.full_name.split(" ").map((word, i) => (
                <span key={i} className="block">
                  {word}
                </span>
              ))}
        </div>
        {showAvatar && person.birth_year && (
          <span className="text-[10px] font-medium text-stone-400 leading-none">
            {person.birth_year}
            {person.is_deceased && person.death_year ? `–${person.death_year}` : ""}
          </span>
        )}
      </div>
    </div>
  );

  if (onClickCard || onClickName) {
    return content;
  }

  return (
    <button
      type="button"
      data-person-id={person.id}
      onClick={() => setMemberModalId(person.id)}
      aria-label={`Xem thông tin ${person.full_name}`}
      className="block min-h-11 w-fit"
    >
      {content}
    </button>
  );
}
