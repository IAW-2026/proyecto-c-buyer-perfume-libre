"use client";

import { useSyncExternalStore, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth, useClerk, useUser } from "@clerk/nextjs";

interface AuthTransitionState {
  isSigningOut: boolean;
  signedOutConfirmed: boolean;
}

// --- STORE GLOBAL COMPARTIDO ---
let authTransitionState: AuthTransitionState = {
  isSigningOut: false,
  signedOutConfirmed: false,
};

const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function updateAuthTransitionState(partial: Partial<AuthTransitionState>) {
  const next: AuthTransitionState = {
    ...authTransitionState,
    ...partial,
  };
  if (
    next.isSigningOut === authTransitionState.isSigningOut &&
    next.signedOutConfirmed === authTransitionState.signedOutConfirmed
  ) {
    return;
  }
  authTransitionState = next;
  notifyListeners();
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function getSnapshot(): AuthTransitionState {
  return authTransitionState;
}

const SERVER_SNAPSHOT: AuthTransitionState = {
  isSigningOut: false,
  signedOutConfirmed: false,
};

function getServerSnapshot(): AuthTransitionState {
  return SERVER_SNAPSHOT;
}

// Handler global único en fase de captura para coordinar el cierre de sesión real
let isWindowListenerAttached = false;
let globalClerkInstance: ReturnType<typeof useClerk> | null = null;
let globalRouterInstance: ReturnType<typeof useRouter> | null = null;

function setupGlobalWindowListener(
  clerk: ReturnType<typeof useClerk>,
  router: ReturnType<typeof useRouter>,
) {
  globalClerkInstance = clerk;
  globalRouterInstance = router;

  if (isWindowListenerAttached || typeof window === "undefined") return;
  isWindowListenerAttached = true;

  window.addEventListener(
    "click",
    async (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const button = target.closest(
        "button, [role='menuitem'], [role='button'], a",
      );
      if (!button) return;

      const text = button.textContent?.toLowerCase() || "";
      const className = button.className?.toString() || "";
      const esBotonSignOut =
        text.includes("cerrar sesión") ||
        text.includes("sign out") ||
        text.includes("log out") ||
        className.includes("signOut") ||
        button.getAttribute("data-localization-key") ===
          "userButton.action__signOut";

      if (!esBotonSignOut) return;

      // Evitar doble disparo si ya hay un cierre de sesión en progreso
      if (authTransitionState.isSigningOut) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (
        globalClerkInstance &&
        typeof globalClerkInstance.signOut === "function"
      ) {
        // Interceptamos en fase captura para controlar exactamente cuándo concluye la revocación de cookies
        e.preventDefault();
        e.stopPropagation();

        updateAuthTransitionState({ isSigningOut: true });
        try {
          await globalClerkInstance.signOut();
          updateAuthTransitionState({ signedOutConfirmed: true });
          globalRouterInstance?.refresh();
        } catch {
          // Si signOut falla, mantenemos el estado previo sin marcar cierre confirmado
        } finally {
          updateAuthTransitionState({ isSigningOut: false });
        }
      }
    },
    true,
  );
}

export function useOptimisticAuth(
  initialSignedIn: boolean,
  initialAdmin: boolean,
) {
  const { isSignedIn, isLoaded: isAuthLoaded } = useAuth();
  const { user, isLoaded: isUserLoaded } = useUser();
  const clerk = useClerk();
  const router = useRouter();

  const { isSigningOut, signedOutConfirmed } = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  // Registrar el listener global único
  useEffect(() => {
    setupGlobalWindowListener(clerk, router);
  }, [clerk, router]);

  // Si Clerk confirma un nuevo inicio de sesión activo, limpiamos signedOutConfirmed
  const prevSignedIn = useRef(isSignedIn);
  useEffect(() => {
    if (isAuthLoaded) {
      if (isSignedIn && (!prevSignedIn.current || signedOutConfirmed)) {
        updateAuthTransitionState({ signedOutConfirmed: false });
      }
      prevSignedIn.current = isSignedIn;
    }
  }, [isAuthLoaded, isSignedIn, signedOutConfirmed]);

  // Solo pasamos a deslogueado cuando Clerk confirma cierre o signOut() resolvió con éxito
  const signedIn =
    !signedOutConfirmed &&
    (isAuthLoaded ? (isSignedIn ?? false) : initialSignedIn);

  const esAdmin = isUserLoaded
    ? user?.publicMetadata?.rol === "ADMIN"
    : initialSignedIn
      ? initialAdmin
      : undefined;

  return {
    signedIn,
    esAdmin,
    user,
    isSigningOut,
  };
}
