import { startTransition, type FormEvent } from "react";

/**
 * Gửi biểu mẫu qua useActionState mà KHÔNG để React tự xoá các ô đã nhập.
 * (Với <form action={...}>, React 19 đặt lại biểu mẫu sau mỗi lần gửi – kể cả khi báo lỗi.)
 */
export function submitKeep(run: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => run(fd));
  };
}
