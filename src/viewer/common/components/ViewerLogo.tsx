import Link from 'next/link';
import { useContext } from 'react';
import SparkLogoInverted from '../../../assets/spark-logo-inverted.svg';
import SparkLogo from '../../../assets/spark-logo.svg';
import { ThemeContext } from '../../../pages/_app';

/**
 * The spark logo, shown at the start of the viewer toolbar (which replaces
 * the site header on viewer pages).
 */
export default function ViewerLogo() {
    const [theme] = useContext(ThemeContext);
    const Logo = theme === 'dark' ? SparkLogo : SparkLogoInverted;

    return (
        <Link href="/" className="viewer-logo">
            <Logo width="28" height="28" />
            spark
        </Link>
    );
}
