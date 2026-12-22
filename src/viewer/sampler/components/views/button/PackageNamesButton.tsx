import { Dispatch, SetStateAction } from 'react';
import Button from './Button';

export interface PackageNamesButtonProps {
    showPackageNames: boolean;
    setShowPackageNames: Dispatch<SetStateAction<boolean>>;
}

export default function PackageNamesButton({
    showPackageNames,
    setShowPackageNames,
}: PackageNamesButtonProps) {
    return (
        <Button
            value={showPackageNames}
            setValue={setShowPackageNames}
            title="Package Names"
            labelTrue="Shown"
            labelFalse="Hidden"
        >
            <p>
                Frames show the fully qualified class name, including the
                package.
            </p>
            <p>Frames show the class name without the package.</p>
        </Button>
    );
}
