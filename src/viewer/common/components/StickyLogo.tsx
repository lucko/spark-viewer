import Link from 'next/link';
import { useContext } from 'react';
import SparkLogoInverted from '../../../assets/spark-logo-inverted.svg';
import SparkLogo from '../../../assets/spark-logo.svg';
import { ThemeContext } from '../../../pages/_app';

export interface StickyLogoProps {
    visible: boolean;
}

export default function StickyLogo({ visible }: StickyLogoProps) {
    const [theme] = useContext(ThemeContext);
    const Logo = theme === 'dark' ? SparkLogo : SparkLogoInverted;

    return (
        <Link
            href="/"
            className={'sticky-logo' + (visible ? ' visible' : '')}
            aria-label="spark home"
            aria-hidden={!visible}
            tabIndex={visible ? 0 : -1}
        >
            <Logo width="32" height="32" />
        </Link>
    );
}
