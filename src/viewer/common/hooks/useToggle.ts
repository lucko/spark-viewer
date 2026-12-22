import { Dispatch, SetStateAction, useCallback } from 'react';
import usePreference from './usePreference';

export type Toggle = [boolean, Dispatch<SetStateAction<boolean>>, () => void];

export default function useToggle(name: string, defaultValue: boolean): Toggle {
    const [value, setValue] = usePreference(name, defaultValue);

    const toggle = useCallback(() => {
        setValue(prev => !prev);
    }, [setValue]);

    return [value, setValue, toggle];
}
