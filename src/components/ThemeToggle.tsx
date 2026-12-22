import { faMoon, faSun } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import classNames from 'classnames';
import { useContext } from 'react';
import { ThemeContext } from '../pages/_app';
import styles from '../style/header.module.scss';

export interface ThemeToggleProps {
    className?: string;
}

export default function ThemeToggle({ className }: ThemeToggleProps) {
    const [theme, setTheme] = useContext(ThemeContext);
    return (
        <button
            className={classNames(styles['theme-toggle'], className)}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title={`${theme} mode`}
            aria-label={`Switch between dark and light mode (currently ${theme} mode)`}
        >
            <FontAwesomeIcon icon={theme === 'dark' ? faMoon : faSun} />
        </button>
    );
}
