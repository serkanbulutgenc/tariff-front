import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { membershipQuery } from "#/lib/membership";
import { roleOf } from "#/lib/recent";
import { browserRecents } from "#/lib/recents";
import { useSession } from "#/lib/session";

/** Notes a Son Ziyaret. Renders nothing; does nothing while membership is off. */
export function RecordVisit({ code, name }: { code: string; name: string }) {
	const { data: enabled } = useQuery(membershipQuery());
	// Keyed: another Kod is another visit.
	return enabled ? <Record key={code} code={code} name={name} /> : null;
}

function Record({ code, name }: { code: string; name: string }) {
	const { session } = useSession();
	const role = roleOf(session?.status);
	// Once per view: logging out on a page must not put the Üye's visit to it
	// into the Ziyaretçi's list.
	const noted = useRef(false);

	useEffect(() => {
		if (!role || noted.current) return;
		noted.current = true;
		browserRecents().visit(role, { code, name });
	}, [role, code, name]);

	return null;
}
