"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { OrientationSample } from "@/lib/orientation";

export type MotionPermission = "unknown" | "granted" | "denied" | "unsupported";

type DeviceOrientationEventWithCompass = DeviceOrientationEvent & {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
};

type DeviceOrientationConstructorWithPermission =
  typeof DeviceOrientationEvent & {
    requestPermission?: () => Promise<"granted" | "denied">;
  };

const subscribeNoop = () => () => {};

const getSupportedSnapshot = () =>
  typeof window !== "undefined" && "DeviceOrientationEvent" in window;

const getSupportedServerSnapshot = () => false;

export function useDeviceOrientation(enabled: boolean) {
  const sampleRef = useRef<OrientationSample | null>(null);
  const [hasSample, setHasSample] = useState(false);
  const [permission, setPermission] = useState<MotionPermission>("unknown");

  const supported = useSyncExternalStore(
    subscribeNoop,
    getSupportedSnapshot,
    getSupportedServerSnapshot,
  );

  const getSample = useCallback(() => sampleRef.current, []);

  const request = useCallback(async (): Promise<boolean> => {
    sampleRef.current = null;
    setHasSample(false);

    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
      setPermission("unsupported");
      return false;
    }

    const constructor =
      window.DeviceOrientationEvent as DeviceOrientationConstructorWithPermission;

    if (typeof constructor.requestPermission !== "function") {
      setPermission("granted");
      return true;
    }

    try {
      const result = await constructor.requestPermission();
      if (result === "granted") {
        setPermission("granted");
        return true;
      }
      setPermission("denied");
      return false;
    } catch {
      setPermission("denied");
      return false;
    }
  }, []);

  useEffect(() => {
    if (!enabled || permission !== "granted") return;

    let receivedAbsolute = false;

    const handle = (event: Event) => {
      const orientation = event as DeviceOrientationEventWithCompass;
      if (
        orientation.alpha == null ||
        orientation.beta == null ||
        orientation.gamma == null
      ) {
        return;
      }

      const heading = orientation.webkitCompassHeading;

      sampleRef.current = {
        alpha: orientation.alpha,
        beta: orientation.beta,
        gamma: orientation.gamma,
        screenAngle: window.screen.orientation?.angle ?? 0,
        compassHeading:
          typeof heading === "number" && Number.isFinite(heading) && heading >= 0
            ? heading
            : null,
        absolute: orientation.absolute ?? false,
      };
      setHasSample(true);
    };

    const onAbsolute = (event: Event) => {
      // Devices without a compass may send one empty absolute event; it must
      // not silence the relative readings.
      if ((event as DeviceOrientationEvent).alpha != null) receivedAbsolute = true;
      handle(event);
    };

    const onRelative = (event: Event) => {
      if (!receivedAbsolute) handle(event);
    };

    window.addEventListener(
      "deviceorientationabsolute",
      onAbsolute as EventListener,
      true,
    );
    window.addEventListener(
      "deviceorientation",
      onRelative as EventListener,
      true,
    );

    return () => {
      window.removeEventListener(
        "deviceorientationabsolute",
        onAbsolute as EventListener,
        true,
      );
      window.removeEventListener(
        "deviceorientation",
        onRelative as EventListener,
        true,
      );
    };
  }, [enabled, permission]);

  return { supported, permission, getSample, hasSample, request };
}
