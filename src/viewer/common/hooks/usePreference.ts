import { get as lsGet, set as lsSet } from 'local-storage';
import { Dispatch, SetStateAction, useEffect, useState } from 'react';

export default function usePreference<T>(
    name: string,
    defaultValue: T
): [T, Dispatch<SetStateAction<T>>] {
    const [value, setValue] = useState<T>(() => {
        const pref = lsGet(name);
        return pref !== null ? (pref as T) : defaultValue;
    });

    useEffect(() => {
        lsSet(name, value);
    }, [name, value]);

    return [value, setValue];
}
