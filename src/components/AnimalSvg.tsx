import { AnimalId } from '../game/types';

interface AnimalSvgProps {
  animal: AnimalId;
  className?: string;
  happy?: boolean;
  locked?: boolean;
}

export function AnimalSvg({ animal, className = 'w-16 h-16', happy = false, locked = false }: AnimalSvgProps) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={className}
      aria-hidden="true"
      style={locked ? { filter: 'brightness(0.18) saturate(0.2)', opacity: 0.72 } : undefined}
    >
      {animal === 'panda' && (
        <g>
          <circle cx="21" cy="22" r="10" fill="#2C282B" />
          <circle cx="59" cy="22" r="10" fill="#2C282B" />
          <ellipse cx="40" cy="43" rx="26" ry="23" fill="#FFFFFF" stroke="#2C282B" strokeWidth="3" />
          <ellipse cx="29" cy="39" rx="7.5" ry="9" transform="rotate(-14 29 39)" fill="#312C30" />
          <ellipse cx="51" cy="39" rx="7.5" ry="9" transform="rotate(14 51 39)" fill="#312C30" />
          {happy ? (
            <>
              <path d="M25 39 Q29 34 33 39" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M47 39 Q51 34 55 39" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="29" cy="38" r="3.4" fill="#FFFFFF" />
              <circle cx="51" cy="38" r="3.4" fill="#FFFFFF" />
              <circle cx="29.5" cy="38.2" r="2" fill="#181517" />
              <circle cx="51.5" cy="38.2" r="2" fill="#181517" />
            </>
          )}
          <ellipse cx="22" cy="48" rx="4.5" ry="2.8" fill="#FF98B0" opacity="0.7" />
          <ellipse cx="58" cy="48" rx="4.5" ry="2.8" fill="#FF98B0" opacity="0.7" />
          <ellipse cx="40" cy="46" rx="4.5" ry="3.2" fill="#2C282B" />
          {happy ? (
            <path d="M35 51 A5 5 0 0 0 45 51 Z" fill="#F0718A" stroke="#2C282B" strokeWidth="2" />
          ) : (
            <path d="M36 51 Q38 54 40 51 Q42 54 44 51" stroke="#2C282B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          )}
        </g>
      )}

      {animal === 'rabbit' && (
        <g>
          <g transform="rotate(-12 28 24)">
            <ellipse cx="28" cy="18" rx="7.5" ry="16" fill="#FFF6F0" stroke="#9C7A70" strokeWidth="2.6" />
            <ellipse cx="28" cy="19" rx="4" ry="10.5" fill="#F9A8B8" />
          </g>
          <g transform="rotate(12 52 24)">
            <ellipse cx="52" cy="18" rx="7.5" ry="16" fill="#FFF6F0" stroke="#9C7A70" strokeWidth="2.6" />
            <ellipse cx="52" cy="19" rx="4" ry="10.5" fill="#F9A8B8" />
          </g>
          <ellipse cx="40" cy="46" rx="25" ry="21" fill="#FFF6F0" stroke="#9C7A70" strokeWidth="2.8" />
          <ellipse cx="23" cy="49" rx="5" ry="3" fill="#FFA0B2" opacity="0.65" />
          <ellipse cx="57" cy="49" rx="5" ry="3" fill="#FFA0B2" opacity="0.65" />
          {happy ? (
            <>
              <path d="M26 44 Q30 39 34 44" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M46 44 Q50 39 54 44" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="30" cy="43" r="4.2" fill="#231D1A" />
              <circle cx="50" cy="43" r="4.2" fill="#231D1A" />
              <circle cx="28.6" cy="41.4" r="1.6" fill="#FFFFFF" />
              <circle cx="48.6" cy="41.4" r="1.6" fill="#FFFFFF" />
            </>
          )}
          <circle cx="40" cy="49" r="3" fill="#F5849A" />
          <path d="M36 53 Q38 56 40 53 Q42 56 44 53" stroke="#7A5A50" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {animal === 'kitten' && (
        <g>
          <polygon points="18,36 22,12 37,26" fill="#FFBE76" stroke="#8F5019" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="22,31 24,18 33,27" fill="#FFA2B5" />
          <polygon points="62,36 58,12 43,26" fill="#FFBE76" stroke="#8F5019" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="58,31 56,18 47,27" fill="#FFA2B5" />
          <ellipse cx="40" cy="45" rx="26" ry="22" fill="#FFD39B" stroke="#8F5019" strokeWidth="2.8" />
          <ellipse cx="33" cy="29" rx="2.4" ry="5" fill="#D97E30" />
          <ellipse cx="40" cy="28" rx="2.5" ry="5.5" fill="#D97E30" />
          <ellipse cx="47" cy="29" rx="2.4" ry="5" fill="#D97E30" />
          <ellipse cx="22" cy="49" rx="4.5" ry="2.8" fill="#FF98B0" opacity="0.65" />
          <ellipse cx="58" cy="49" rx="4.5" ry="2.8" fill="#FF98B0" opacity="0.65" />
          {happy ? (
            <>
              <path d="M25 43 Q30 38 35 43" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M45 43 Q50 38 55 43" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="30" cy="42" r="4.3" fill="#231D1A" />
              <circle cx="50" cy="42" r="4.3" fill="#231D1A" />
              <circle cx="28.5" cy="40.5" r="1.7" fill="#FFFFFF" />
              <circle cx="48.5" cy="40.5" r="1.7" fill="#FFFFFF" />
            </>
          )}
          <path d="M12 46 L23 48 M12 52 L23 51 M68 46 L57 48 M68 52 L57 51" stroke="#8F5019" strokeWidth="2" strokeLinecap="round" />
          <polygon points="37,48 43,48 40,52" fill="#F27C92" />
          <path d="M36 53 Q38 56 40 53 Q42 56 44 53" stroke="#6E3E16" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {animal === 'puppy' && (
        <g>
          <ellipse cx="16" cy="45" rx="8.5" ry="15" transform="rotate(14 16 45)" fill="#8D552E" stroke="#532F16" strokeWidth="2.6" />
          <ellipse cx="64" cy="45" rx="8.5" ry="15" transform="rotate(-14 64 45)" fill="#8D552E" stroke="#532F16" strokeWidth="2.6" />
          <ellipse cx="40" cy="42" rx="24" ry="22" fill="#EBB986" stroke="#6B3E1E" strokeWidth="2.8" />
          <ellipse cx="40" cy="51" rx="13.5" ry="9.5" fill="#FFF3E1" />
          <ellipse cx="22" cy="46" rx="4.2" ry="2.6" fill="#FF98B0" opacity="0.55" />
          <ellipse cx="58" cy="46" rx="4.2" ry="2.6" fill="#FF98B0" opacity="0.55" />
          {happy ? (
            <>
              <path d="M25 39 Q30 34 35 39" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M45 39 Q50 34 55 39" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="30" cy="39" r="4.3" fill="#231D1A" />
              <circle cx="50" cy="39" r="4.3" fill="#231D1A" />
              <circle cx="28.5" cy="37.4" r="1.7" fill="#FFFFFF" />
              <circle cx="48.5" cy="37.4" r="1.7" fill="#FFFFFF" />
            </>
          )}
          <ellipse cx="40" cy="47" rx="4.8" ry="3.5" fill="#332219" />
          {happy && <ellipse cx="40" cy="57" rx="3.8" ry="4.6" fill="#F26A8D" />}
          <path d="M35 52 Q40 56 45 52" stroke="#5B3418" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {animal === 'fox' && (
        <g>
          <polygon points="15,38 20,10 38,26" fill="#F0712B" stroke="#7E320B" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="21,34 24,18 33,27" fill="#FFF2E1" />
          <polygon points="65,38 60,10 42,26" fill="#F0712B" stroke="#7E320B" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="59,34 56,18 47,27" fill="#FFF2E1" />
          <ellipse cx="40" cy="45" rx="26" ry="21" fill="#F47F34" stroke="#7E320B" strokeWidth="2.8" />
          <path d="M14 46 Q32 42 40 50 Q48 42 66 46 Q57 65 40 65 Q23 65 14 46 Z" fill="#FFF4E6" />
          <ellipse cx="22" cy="50" rx="4.5" ry="2.6" fill="#FF94A8" opacity="0.55" />
          <ellipse cx="58" cy="50" rx="4.5" ry="2.6" fill="#FF94A8" opacity="0.55" />
          {happy ? (
            <>
              <path d="M25 41 Q30 36 35 41" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M45 41 Q50 36 55 41" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="30" cy="41" r="4.2" fill="#231D1A" />
              <circle cx="50" cy="41" r="4.2" fill="#231D1A" />
              <circle cx="28.5" cy="39.5" r="1.6" fill="#FFFFFF" />
              <circle cx="48.5" cy="39.5" r="1.6" fill="#FFFFFF" />
            </>
          )}
          <ellipse cx="40" cy="50" rx="4" ry="3" fill="#2B211C" />
          <path d="M35 55 Q40 59 45 55" stroke="#5A3318" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {animal === 'penguin' && (
        <g>
          <ellipse cx="18" cy="48" rx="6" ry="11" transform="rotate(20 18 48)" fill="#334866" stroke="#1D293A" strokeWidth="2.2" />
          <ellipse cx="62" cy="48" rx="6" ry="11" transform="rotate(-20 62 48)" fill="#334866" stroke="#1D293A" strokeWidth="2.2" />
          <ellipse cx="40" cy="44" rx="23" ry="24" fill="#334866" stroke="#1D293A" strokeWidth="2.8" />
          <ellipse cx="32" cy="40" rx="10" ry="11" fill="#FFFFFF" />
          <ellipse cx="48" cy="40" rx="10" ry="11" fill="#FFFFFF" />
          <ellipse cx="40" cy="51" rx="17" ry="14" fill="#FFFFFF" />
          <ellipse cx="24" cy="46" rx="4.2" ry="2.6" fill="#FFA0B2" opacity="0.65" />
          <ellipse cx="56" cy="46" rx="4.2" ry="2.6" fill="#FFA0B2" opacity="0.65" />
          {happy ? (
            <>
              <path d="M27 40 Q31 35 35 40" stroke="#1D293A" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M45 40 Q49 35 53 40" stroke="#1D293A" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="31" cy="39" r="4" fill="#1D293A" />
              <circle cx="49" cy="39" r="4" fill="#1D293A" />
              <circle cx="29.8" cy="37.6" r="1.5" fill="#FFFFFF" />
              <circle cx="47.8" cy="37.6" r="1.5" fill="#FFFFFF" />
            </>
          )}
          <polygon points="34,45 46,45 40,53" fill="#FF9C24" stroke="#A65400" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}

      {animal === 'koala' && (
        <g>
          <circle cx="17" cy="30" r="12.5" fill="#9EA8B3" stroke="#4B5560" strokeWidth="2.6" />
          <circle cx="18" cy="31" r="7" fill="#F7F2EC" />
          <circle cx="63" cy="30" r="12.5" fill="#9EA8B3" stroke="#4B5560" strokeWidth="2.6" />
          <circle cx="62" cy="31" r="7" fill="#F7F2EC" />
          <ellipse cx="40" cy="44" rx="25" ry="22" fill="#B5BEC7" stroke="#4B5560" strokeWidth="2.8" />
          <ellipse cx="22" cy="47" rx="4.6" ry="2.8" fill="#FF98B0" opacity="0.6" />
          <ellipse cx="58" cy="47" rx="4.6" ry="2.8" fill="#FF98B0" opacity="0.6" />
          {happy ? (
            <>
              <path d="M24 41 Q29 36 34 41" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M46 41 Q51 36 56 41" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="29" cy="41" r="4.1" fill="#231D1A" />
              <circle cx="51" cy="41" r="4.1" fill="#231D1A" />
              <circle cx="27.6" cy="39.5" r="1.6" fill="#FFFFFF" />
              <circle cx="49.6" cy="39.5" r="1.6" fill="#FFFFFF" />
            </>
          )}
          <ellipse cx="40" cy="47" rx="6.2" ry="7.6" fill="#333840" />
          <ellipse cx="38" cy="43.5" rx="2" ry="1.3" transform="rotate(-24 38 43.5)" fill="#FFFFFF" opacity="0.55" />
          <path d="M35 58 Q40 62 45 58" stroke="#3E464F" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {animal === 'duckling' && (
        <g>
          <ellipse cx="37" cy="18" rx="5.5" ry="9" transform="rotate(-20 37 18)" fill="#FFD93B" stroke="#B87800" strokeWidth="2.2" />
          <ellipse cx="44" cy="20" rx="4.5" ry="7.5" transform="rotate(20 44 20)" fill="#FFD93B" stroke="#B87800" strokeWidth="2.2" />
          <ellipse cx="40" cy="44" rx="25" ry="23" fill="#FFE457" stroke="#B87800" strokeWidth="2.8" />
          <ellipse cx="40" cy="56" rx="14.5" ry="7.5" fill="#FFF7C2" />
          <ellipse cx="23" cy="47" rx="4.8" ry="2.8" fill="#FF8AA0" opacity="0.65" />
          <ellipse cx="57" cy="47" rx="4.8" ry="2.8" fill="#FF8AA0" opacity="0.65" />
          {happy ? (
            <>
              <path d="M25 41 Q30 36 35 41" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M45 41 Q50 36 55 41" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="30" cy="41" r="4.3" fill="#231D1A" />
              <circle cx="50" cy="41" r="4.3" fill="#231D1A" />
              <circle cx="28.5" cy="39.4" r="1.7" fill="#FFFFFF" />
              <circle cx="48.5" cy="39.4" r="1.7" fill="#FFFFFF" />
            </>
          )}
          <ellipse cx="40" cy="50" rx="9.5" ry="4.8" fill="#FF9021" stroke="#A84700" strokeWidth="2.2" />
          <path d="M33 50 Q40 53 47 50" stroke="#A84700" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </g>
      )}

      {animal === 'bear' && (
        <g>
          <circle cx="21" cy="24" r="9.5" fill="#B57444" stroke="#5C3316" strokeWidth="2.6" />
          <circle cx="21" cy="24" r="5" fill="#E8BE96" />
          <circle cx="59" cy="24" r="9.5" fill="#B57444" stroke="#5C3316" strokeWidth="2.6" />
          <circle cx="59" cy="24" r="5" fill="#E8BE96" />
          <ellipse cx="40" cy="44" rx="25.5" ry="22.5" fill="#C48352" stroke="#5C3316" strokeWidth="2.8" />
          <ellipse cx="40" cy="51" rx="13" ry="9.5" fill="#F7E3CC" />
          <ellipse cx="22" cy="46" rx="4.4" ry="2.6" fill="#FF98B0" opacity="0.55" />
          <ellipse cx="58" cy="46" rx="4.4" ry="2.6" fill="#FF98B0" opacity="0.55" />
          {happy ? (
            <>
              <path d="M25 39 Q30 34 35 39" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M45 39 Q50 34 55 39" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="30" cy="39" r="4.2" fill="#231D1A" />
              <circle cx="50" cy="39" r="4.2" fill="#231D1A" />
              <circle cx="28.5" cy="37.5" r="1.6" fill="#FFFFFF" />
              <circle cx="48.5" cy="37.5" r="1.6" fill="#FFFFFF" />
            </>
          )}
          <ellipse cx="40" cy="47" rx="4.8" ry="3.5" fill="#382114" />
          <path d="M35 53 Q40 57 45 53" stroke="#5C3316" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {animal === 'owl' && (
        <g>
          <polygon points="18,30 18,12 34,24" fill="#7C5FA8" stroke="#3E2B5C" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="62,30 62,12 46,24" fill="#7C5FA8" stroke="#3E2B5C" strokeWidth="2.4" strokeLinejoin="round" />
          <ellipse cx="40" cy="44" rx="24" ry="24" fill="#9276BC" stroke="#3E2B5C" strokeWidth="2.8" />
          <circle cx="31" cy="41" r="10.5" fill="#F7F0FF" />
          <circle cx="49" cy="41" r="10.5" fill="#F7F0FF" />
          <ellipse cx="40" cy="52" rx="16" ry="13" fill="#F7F0FF" />
          <ellipse cx="24" cy="48" rx="4" ry="2.5" fill="#FFA0B8" opacity="0.6" />
          <ellipse cx="56" cy="48" rx="4" ry="2.5" fill="#FFA0B8" opacity="0.6" />
          {happy ? (
            <>
              <path d="M26 41 Q31 36 36 41" stroke="#2D1E42" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M44 41 Q49 36 54 41" stroke="#2D1E42" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="31" cy="41" r="4.5" fill="#2D1E42" />
              <circle cx="49" cy="41" r="4.5" fill="#2D1E42" />
              <circle cx="29.4" cy="39.4" r="1.7" fill="#FFFFFF" />
              <circle cx="47.4" cy="39.4" r="1.7" fill="#FFFFFF" />
            </>
          )}
          <polygon points="35.5,46 44.5,46 40,54" fill="#FFB224" stroke="#995700" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}

      {animal === 'hamster' && (
        <g>
          <circle cx="22" cy="24" r="8" fill="#EAA761" stroke="#8A4F1C" strokeWidth="2.4" />
          <circle cx="22" cy="24" r="4.3" fill="#FFA8C0" />
          <circle cx="58" cy="24" r="8" fill="#EAA761" stroke="#8A4F1C" strokeWidth="2.4" />
          <circle cx="58" cy="24" r="4.3" fill="#FFA8C0" />
          <ellipse cx="40" cy="45" rx="27" ry="21" fill="#F5BA78" stroke="#8A4F1C" strokeWidth="2.8" />
          <circle cx="27" cy="51" r="10.5" fill="#FFF9F0" />
          <circle cx="53" cy="51" r="10.5" fill="#FFF9F0" />
          <ellipse cx="40" cy="53" rx="12" ry="10.5" fill="#FFF9F0" />
          <ellipse cx="22" cy="49" rx="5.2" ry="3.2" fill="#FF94B2" opacity="0.72" />
          <ellipse cx="58" cy="49" rx="5.2" ry="3.2" fill="#FF94B2" opacity="0.72" />
          {happy ? (
            <>
              <path d="M25 41 Q30 36 35 41" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M45 41 Q50 36 55 41" stroke="#2B2118" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="30" cy="41" r="4.2" fill="#231D1A" />
              <circle cx="50" cy="41" r="4.2" fill="#231D1A" />
              <circle cx="28.5" cy="39.5" r="1.6" fill="#FFFFFF" />
              <circle cx="48.5" cy="39.5" r="1.6" fill="#FFFFFF" />
            </>
          )}
          <circle cx="40" cy="48" r="3" fill="#F47696" />
          <path d="M36 53 Q38 56 40 53 Q42 56 44 53" stroke="#7A4519" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {animal === 'unicorn' && (
        <g>
          <polygon points="34,26 40,6 46,26" fill="#FFD94A" stroke="#9E6800" strokeWidth="2.3" strokeLinejoin="round" />
          <polygon points="19,32 20,14 34,25" fill="#FFF9FF" stroke="#8F63A8" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="61,32 60,14 46,25" fill="#FFF9FF" stroke="#8F63A8" strokeWidth="2.4" strokeLinejoin="round" />
          <ellipse cx="40" cy="45" rx="25" ry="21.5" fill="#FFF9FF" stroke="#8F63A8" strokeWidth="2.8" />
          <ellipse cx="32" cy="27" rx="6.5" ry="4.8" transform="rotate(-18 32 27)" fill="#FF7CB8" />
          <ellipse cx="40" cy="26" rx="6.5" ry="5" fill="#89E0FF" />
          <ellipse cx="48" cy="27" rx="6.5" ry="4.8" transform="rotate(18 48 27)" fill="#C48CFF" />
          <ellipse cx="22" cy="48" rx="4.6" ry="2.8" fill="#FF92D0" opacity="0.65" />
          <ellipse cx="58" cy="48" rx="4.6" ry="2.8" fill="#FF92D0" opacity="0.65" />
          {happy ? (
            <>
              <path d="M25 42 Q30 37 35 42" stroke="#452757" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M45 42 Q50 37 55 42" stroke="#452757" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="30" cy="42" r="4.2" fill="#452757" />
              <circle cx="50" cy="42" r="4.2" fill="#452757" />
              <circle cx="28.5" cy="40.4" r="1.7" fill="#FFFFFF" />
              <circle cx="48.5" cy="40.4" r="1.7" fill="#FFFFFF" />
            </>
          )}
          <ellipse cx="40" cy="53" rx="11.5" ry="6.8" fill="#FFE8FA" />
          <circle cx="36" cy="51.5" r="1.6" fill="#8F63A8" />
          <circle cx="44" cy="51.5" r="1.6" fill="#8F63A8" />
          <path d="M36 56 Q40 59.5 44 56" stroke="#6E448A" strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      )}
    </svg>
  );
}

/**
 * Custom inline SVG game emblem lockup for Bubble Rescue.
 */
export function BubbleRescueLogo({ className = 'w-full max-w-[420px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 460 168" className={className} role="img" aria-label="Bubble Rescue">
      <defs>
        <radialGradient id="logoBubblePink" cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="30%" stopColor="#FF9ED2" />
          <stop offset="80%" stopColor="#E9428B" />
          <stop offset="100%" stopColor="#9A1752" />
        </radialGradient>
        <radialGradient id="logoBubbleBlue" cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="32%" stopColor="#8EE2FF" />
          <stop offset="82%" stopColor="#1B92F0" />
          <stop offset="100%" stopColor="#0C4A94" />
        </radialGradient>
        <radialGradient id="logoBubbleGold" cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="35%" stopColor="#FFF08E" />
          <stop offset="82%" stopColor="#F8A812" />
          <stop offset="100%" stopColor="#A65D00" />
        </radialGradient>
        <filter id="logoShadow" x="-10%" y="-10%" width="120%" height="135%">
          <feDropShadow dx="0" dy="6" stdDeviation="3" floodColor="#1E140B" floodOpacity="0.45" />
        </filter>
      </defs>

      {/* Decorative flanking glossy orbs */}
      <g filter="url(#logoShadow)">
        <circle cx="52" cy="76" r="32" fill="url(#logoBubbleBlue)" stroke="#0D4580" strokeWidth="3.5" />
        <ellipse cx="41" cy="62" rx="9" ry="5" transform="rotate(-32 41 62)" fill="#FFFFFF" opacity="0.82" />
        <circle cx="408" cy="76" r="32" fill="url(#logoBubblePink)" stroke="#7F1342" strokeWidth="3.5" />
        <ellipse cx="397" cy="62" rx="9" ry="5" transform="rotate(-32 397 62)" fill="#FFFFFF" opacity="0.82" />
        <circle cx="230" cy="24" r="19" fill="url(#logoBubbleGold)" stroke="#9A5900" strokeWidth="3" />
        <ellipse cx="222" cy="16" rx="5.5" ry="3" transform="rotate(-30 222 16)" fill="#FFFFFF" opacity="0.85" />
      </g>

      {/* Main chunky storybook lettering */}
      <g filter="url(#logoShadow)" textAnchor="middle" fontFamily="Fredoka, ui-rounded, sans-serif" fontWeight="700">
        <text
          x="230"
          y="92"
          fontSize="66"
          fill="#FFF8DF"
          stroke="#264C37"
          strokeWidth="12"
          paintOrder="stroke fill"
          letterSpacing="1"
        >
          BUBBLE
        </text>
        <text
          x="230"
          y="150"
          fontSize="68"
          fill="#FFD43B"
          stroke="#592F0C"
          strokeWidth="12"
          paintOrder="stroke fill"
          letterSpacing="1.5"
        >
          RESCUE
        </text>
      </g>
    </svg>
  );
}
