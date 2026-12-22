import { render, screen, fireEvent } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { MicButton, MicContext } from "../src/components/Microphone";

test.each([
  [false, false, "Talk"],
  [true, false, "बोलें"],
  [false, true, "Stop listening"],
  [true, true, "सुनना रोकें"],
] as const)("microphone in Hindi=%s listening=%s", (h, listening, name) => {
  const command = vi.fn();
  const listen = vi.fn();
  const value = {
    h,
    localOnly: false,
    session: false,
    extended: false,
    paused: false,
    toggleSession: vi.fn(),
    endSession: vi.fn(),
    registerReceiver: vi.fn(),
    listening,
    command,
    listen,
    cancel: vi.fn(),
    recognition: { current: null },
  };
  render(
    <MicContext.Provider value={value}>
      <MicButton />
    </MicContext.Provider>,
  );
  fireEvent.click(screen.getByRole("button", { name, pressed: listening }));
  expect(listen).toHaveBeenCalledWith(command);
});
