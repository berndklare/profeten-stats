import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { ROSTER } from "../../data/roster";

const STORAGE_KEY = "profeten-identity";

interface IdentityState {
  selectedUserId: number | null;
  hasChosen: boolean;
}

function isKnownUserId(userId: number): boolean {
  return ROSTER.some((entry) => entry.userId === userId);
}

/**
 * `null` (key absent) -> never chosen. `"none"` -> explicitly chose nobody.
 * A numeric string -> a chosen player, validated against the roster so a
 * stale id (e.g. after a roster edit) is treated as unset rather than
 * silently highlighting nothing.
 */
function parseStoredValue(raw: string | null): IdentityState {
  if (raw === null) {
    return { selectedUserId: null, hasChosen: false };
  }
  if (raw === "none") {
    return { selectedUserId: null, hasChosen: true };
  }
  const userId = Number(raw);
  if (Number.isFinite(userId) && isKnownUserId(userId)) {
    return { selectedUserId: userId, hasChosen: true };
  }
  return { selectedUserId: null, hasChosen: false };
}

function getInitialState(): IdentityState {
  return parseStoredValue(window.localStorage.getItem(STORAGE_KEY));
}

interface IdentityContextValue {
  selectedUserId: number | null;
  hasChosen: boolean;
  setIdentity: (userId: number | null) => void;
}

const IdentityContext = createContext<IdentityContextValue | null>(null);

export function IdentityProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<IdentityState>(getInitialState);

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY) {
        return;
      }
      setState(parseStoredValue(event.newValue));
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  function setIdentity(userId: number | null) {
    window.localStorage.setItem(
      STORAGE_KEY,
      userId === null ? "none" : String(userId),
    );
    setState({ selectedUserId: userId, hasChosen: true });
  }

  return (
    <IdentityContext.Provider
      value={{
        selectedUserId: state.selectedUserId,
        hasChosen: state.hasChosen,
        setIdentity,
      }}
    >
      {children}
    </IdentityContext.Provider>
  );
}

export function useIdentity(): IdentityContextValue {
  const context = useContext(IdentityContext);
  if (!context) {
    throw new Error("useIdentity must be used within an IdentityProvider");
  }
  return context;
}
