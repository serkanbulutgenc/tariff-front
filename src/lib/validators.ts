import { messages } from "#/lib/messages";

/** What a form field may say about its value; undefined when it is fine. */
export type Check = (value: string) => string | undefined;

const { errors } = messages.auth;

export const required: Check = (value) =>
	value.trim() === "" ? errors.required : undefined;

export const email: Check = (value) => {
	if (value.trim() === "") return errors.required;
	return /^\S+@\S+\.\S+$/.test(value.trim()) ? undefined : errors.invalidEmail;
};

/** A new password: the same bounds as the server's, said before sending. */
export const newPassword: Check = (value) => {
	if (value === "") return errors.required;
	if (value.length < 10) return errors.tooShort;
	if (value.length > 128) return errors.tooLong;
	return undefined;
};

/** The six digits of an e-mailed or authenticator code. */
export const code: Check = (value) => {
	if (value.trim() === "") return errors.required;
	return /^\s*[0-9]{6}\s*$/.test(value) ? undefined : errors.invalidCode;
};

/** TanStack Form validators: while typing once touched, and on submit. */
export const on = (check: Check) => {
	const validate = ({ value }: { value: string }) => check(value);
	return { onChange: validate, onSubmit: validate };
};
