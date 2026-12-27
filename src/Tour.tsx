import * as React from 'react';

import type { TriggerRef } from '@rc-component/trigger';
import Trigger from '@rc-component/trigger';
import { clsx } from 'clsx';
import {
  KeyCode,
  useControlledState,
  useEvent,
  useLayoutEffect,
  useLockFocus,
} from '@rc-component/util';
import { useMemo } from 'react';
import { useClosable } from './hooks/useClosable';
import useTarget from './hooks/useTarget';
import type { TourProps } from './interface';
import Mask from './Mask';
import { getPlacements } from './placements';
import TourStep from './TourStep';
import { getPlacement } from './util';
import Placeholder from './Placeholder';

const CENTER_PLACEHOLDER: React.CSSProperties = {
  left: '50%',
  top: '50%',
  width: 1,
  height: 1,
};
const defaultScrollIntoViewOptions: ScrollIntoViewOptions = {
  block: 'center',
  inline: 'center',
};

export type { TourProps };

// Renders nothing: tells the Tour that the popup content is mounted (and then its DOM node exists)
const MountNotifier: React.FC<{ onMount: (mounted: boolean) => void }> = ({
  onMount,
}) => {
  React.useEffect(() => {
    onMount(true);
    return () => onMount(false);
  }, [onMount]);
  return null;
};

const Tour: React.FC<TourProps> = props => {
  const {
    prefixCls = 'rc-tour',
    steps = [],
    defaultCurrent,
    current,
    keyboard = true,
    focusTrap,
    onChange,
    onClose,
    onFinish,
    open,
    defaultOpen,
    mask = true,
    arrow = true,
    rootClassName,
    placement,
    renderPanel,
    gap,
    animated,
    scrollIntoViewOptions = defaultScrollIntoViewOptions,
    zIndex = 1001,
    closeIcon,
    closable,
    builtinPlacements,
    disabledInteraction,
    styles,
    classNames: tourClassNames,
    className,
    style,
    getPopupContainer,
    ...restProps
  } = props;

  const triggerRef = React.useRef<TriggerRef>(null);

  const [mergedCurrent, setMergedCurrent] = useControlledState(
    defaultCurrent || 0,
    current,
  );

  const [internalOpen, setMergedOpen] = useControlledState(defaultOpen, open);
  const mergedOpen =
    mergedCurrent < 0 || mergedCurrent >= steps.length
      ? false
      : (internalOpen ?? true);

  // Record if already rended in the DOM to avoid `findDOMNode` issue
  const [hasOpened, setHasOpened] = React.useState(mergedOpen);

  const openRef = React.useRef(mergedOpen);

  useLayoutEffect(() => {
    if (mergedOpen) {
      if (!openRef.current) {
        setMergedCurrent(0);
      }

      setHasOpened(true);
    }
    openRef.current = mergedOpen;
  }, [mergedOpen, setMergedCurrent]);

  const {
    target,
    placement: stepPlacement,
    style: stepStyle,
    arrow: stepArrow,
    className: stepClassName,
    mask: stepMask,
    scrollIntoViewOptions:
      stepScrollIntoViewOptions = defaultScrollIntoViewOptions,
    closeIcon: stepCloseIcon,
    closable: stepClosable,
  } = steps[mergedCurrent] || {};

  const mergedClosable = useClosable(
    stepClosable,
    stepCloseIcon,
    closable,
    closeIcon,
  );

  const mergedMask = mergedOpen && (stepMask ?? mask);
  const mergedScrollIntoViewOptions =
    stepScrollIntoViewOptions ?? scrollIntoViewOptions;

  // ====================== Align Target ======================
  const placeholderRef = React.useRef<HTMLDivElement>(null);

  const inlineMode = getPopupContainer === false;

  const [posInfo, targetElement] = useTarget(
    target,
    open,
    gap,
    mergedScrollIntoViewOptions,
    inlineMode,
    placeholderRef,
  );
  const mergedPlacement = getPlacement(targetElement, placement, stepPlacement);

  // ========================= arrow =========================
  const mergedArrow = targetElement
    ? typeof stepArrow === 'undefined'
      ? arrow
      : stepArrow
    : false;
  const arrowPointAtCenter =
    typeof mergedArrow === 'object' ? mergedArrow.pointAtCenter : false;

  useLayoutEffect(() => {
    triggerRef.current?.forceAlign();
  }, [arrowPointAtCenter, mergedCurrent]);

  // ========================= Change =========================
  const onInternalChange = (nextCurrent: number) => {
    setMergedCurrent(nextCurrent);
    onChange?.(nextCurrent);
  };

  const mergedBuiltinPlacements = useMemo(() => {
    if (builtinPlacements) {
      return typeof builtinPlacements === 'function'
        ? builtinPlacements({ arrowPointAtCenter })
        : builtinPlacements;
    }
    return getPlacements(arrowPointAtCenter);
  }, [builtinPlacements, arrowPointAtCenter]);
  const handleClose = () => {
    setMergedOpen(false);
    onClose?.(mergedCurrent);
  };

  // ========================= Esc Close =========================
  // Use Portal's onEsc to handle Escape key with proper stacking logic
  const handleEscClose = useEvent(({ event }: { top: boolean; event: KeyboardEvent }) => {
    if (keyboard && mergedClosable !== null) {
      event.preventDefault();
      handleClose();
    }
  });

  // ========================= Keyboard =========================
  // Support ArrowLeft/ArrowRight to navigate steps.
  const keyboardHandler = useEvent((e: KeyboardEvent) => {
    // Ignore keyboard events from input-like elements to avoid interfering when typing
    if (KeyCode.isEditableTarget(e)) {
      return;
    }

    if (keyboard && e.key === 'ArrowLeft') {
      if (mergedCurrent > 0) {
        e.preventDefault();
        onInternalChange(mergedCurrent - 1);
      }
      return;
    }

    if (keyboard && e.key === 'ArrowRight') {
      if (mergedCurrent < steps.length - 1) {
        e.preventDefault();
        onInternalChange(mergedCurrent + 1);
      }
      return;
    }
  });

  useLayoutEffect(() => {
    if (!mergedOpen) return;
    window.addEventListener('keydown', keyboardHandler);
    return () => {
      window.removeEventListener('keydown', keyboardHandler);
    };
  }, [mergedOpen, keyboardHandler]);

  // ========================== Focus ==========================
  // Same behavior as a modal dialog (WCAG 2.4.3): focus moves into the popup when it opens,
  // stays inside while it is open, and goes back to the previously focused element on close.
  // Default: only trap the focus when the mask blocks the page, like a modal dialog
  const mergedFocusTrap = focusTrap ?? !!mergedMask;
  // The popup can mount after the first commit (e.g. `getPopupContainer` that needs the target),
  // `useLockFocus` only retries once: wait until the popup content is mounted to enable the lock.
  const [popupMounted, setPopupMounted] = React.useState(false);
  useLockFocus(
    mergedOpen && mergedFocusTrap && popupMounted,
    () => triggerRef.current?.popupElement ?? null,
  );

  // Remember what had the focus before the tour (outside of the popup) to give it back on close.
  // Layout effect: it runs before the lock moves the focus into the popup.
  const returnFocusRef = React.useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const active = document.activeElement as HTMLElement | null;
    if (
      mergedOpen &&
      mergedFocusTrap &&
      !triggerRef.current?.popupElement?.contains(active)
    ) {
      returnFocusRef.current = active;
    }
  }, [mergedOpen, mergedFocusTrap]);

  // Must be declared after `useLockFocus`: effects clean up in order, so the lock is released
  // before the focus is restored, otherwise the lock would pull it back into the popup.
  // Only depends on `mergedOpen`: toggling the trap (e.g. next step without mask) must not move the focus.
  React.useEffect(() => {
    if (!mergedOpen) {
      return;
    }
    return () => {
      const lastActive = returnFocusRef.current;
      returnFocusRef.current = null;
      if (
        lastActive &&
        lastActive !== document.body &&
        lastActive.isConnected
      ) {
        lastActive.focus({ preventScroll: true });
      }
    };
  }, [mergedOpen]);

  // ========================= Render =========================
  // Skip if not init yet
  if (targetElement === undefined || !hasOpened) {
    return null;
  }

  const getPopupElement = () => (
    <>
      <MountNotifier onMount={setPopupMounted} />
      <TourStep
        styles={styles}
        classNames={tourClassNames}
        arrow={mergedArrow}
        key="content"
        prefixCls={prefixCls}
        total={steps.length}
        renderPanel={renderPanel}
        onPrev={() => {
          onInternalChange(mergedCurrent - 1);
        }}
        onNext={() => {
          onInternalChange(mergedCurrent + 1);
        }}
        onClose={handleClose}
        current={mergedCurrent}
        onFinish={() => {
          handleClose();
          onFinish?.();
        }}
        {...steps[mergedCurrent]}
        closable={mergedClosable}
      />
    </>
  );

  const mergedShowMask =
    typeof mergedMask === 'boolean' ? mergedMask : !!mergedMask;
  const mergedMaskStyle =
    typeof mergedMask === 'boolean' ? undefined : mergedMask;

  // when targetElement is not exist, use body as triggerDOMNode
  const fallbackDOM = () => {
    return targetElement || document.body;
  };

  return (
    <>
      <Mask
        getPopupContainer={getPopupContainer}
        styles={styles}
        classNames={tourClassNames}
        zIndex={zIndex}
        prefixCls={prefixCls}
        pos={posInfo}
        showMask={mergedShowMask}
        style={mergedMaskStyle?.style}
        fill={mergedMaskStyle?.color}
        open={mergedOpen}
        animated={animated}
        rootClassName={rootClassName}
        disabledInteraction={disabledInteraction}
        onEsc={handleEscClose}
      />
      <Trigger
        {...restProps}
        // `rc-portal` def bug not support `false` but does support and in used.
        getPopupContainer={getPopupContainer as any}
        builtinPlacements={mergedBuiltinPlacements}
        ref={triggerRef}
        popupStyle={stepStyle}
        popupPlacement={mergedPlacement}
        popupVisible={mergedOpen}
        popupClassName={clsx(rootClassName, stepClassName)}
        prefixCls={prefixCls}
        popup={getPopupElement}
        forceRender={false}
        autoDestroy
        zIndex={zIndex}
        arrow={!!mergedArrow}
      >
        <Placeholder
          open={mergedOpen}
          autoLock={!inlineMode}
          getContainer={getPopupContainer as any}
          domRef={placeholderRef}
          fallbackDOM={fallbackDOM}
          className={clsx(
            className,
            rootClassName,
            `${prefixCls}-target-placeholder`,
          )}
          style={{
            ...(posInfo || CENTER_PLACEHOLDER),
            position: inlineMode ? 'absolute' : 'fixed',
            pointerEvents: 'none',
            ...style,
          }}
        />
      </Trigger>
    </>
  );
};

export default Tour;
