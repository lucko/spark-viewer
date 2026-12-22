import { NextPage } from 'next';
import TextBox from '../components/TextBox';

interface ErrorPageProps {
    statusCode?: number;
    err?: Error | null;
}

const ErrorPage: NextPage<ErrorPageProps> = ({ statusCode, err }) => {
    if (statusCode) {
        return <TextBox>Server error {statusCode}</TextBox>;
    }

    return (
        <TextBox>
            <p>
                An unexpected error has occurred. Please report it, with the
                text below and a link to this page, at{' '}
                <a href="https://github.com/lucko/spark-viewer/issues">
                    github.com/lucko/spark-viewer
                </a>
            </p>
            {err && (
                <pre
                    style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
                >
                    {formatError(err)}
                </pre>
            )}
        </TextBox>
    );
};

// only some browsers include the name and message in the stack
function formatError(err: Error) {
    const summary = `${err.name}: ${err.message}`;
    if (!err.stack) return summary;
    return err.stack.includes(summary) ? err.stack : `${summary}\n${err.stack}`;
}

ErrorPage.getInitialProps = ({ res, err }) => {
    const statusCode = res ? res.statusCode : err ? err.statusCode : 404;
    // don't send server-side error objects to the browser
    return { statusCode, err: res ? null : err };
};

export default ErrorPage;
