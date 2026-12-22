import { useRouter } from 'next/router';
import { ViewerToolbarMessage } from './ViewerToolbar';

const LoadingMessage = () => {
    const { query } = useRouter();
    return (
        <ViewerToolbarMessage>
            {query.code === '_' ? 'Loading file...' : 'Downloading...'}
        </ViewerToolbarMessage>
    );
};

export default LoadingMessage;
