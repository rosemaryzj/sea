import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginDialog from "./LoginDialog";
import { renderWithPrime } from "../../test/setup";

test("submits api key and reports validation errors inline", async () => {
  const user = userEvent.setup();
  renderWithPrime(<LoginDialog open onClose={() => undefined} onSuccess={() => undefined} />);
  await user.click(screen.getByRole("button", { name: "确认" }));
  expect(screen.getByText("请输入 API Key")).toBeInTheDocument();
});
