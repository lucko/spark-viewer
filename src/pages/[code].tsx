import { GetServerSidePropsContext } from 'next';
import dynamic from 'next/dynamic';
import Head from 'next/head';
import { Suspense } from 'react';
import SparkLayout from '../components/SparkLayout';
import { env } from '../env';
import { ViewerToolbarMessage } from '../viewer/common/components/ViewerToolbar';
import { NextPageWithLayout } from './_app';

const SparkViewer = dynamic(() => import('../viewer/SparkViewer'));

interface ViewerPageProps {
    code: string;
}

const ViewerPage: NextPageWithLayout<ViewerPageProps> = ({ code }) => {
    return (
        <>
            {code !== '_' && <ThumbnailMetaTags code={code} />}
            <Suspense
                fallback={
                    <SparkLayout header={null}>
                        <ViewerToolbarMessage>Loading...</ViewerToolbarMessage>
                    </SparkLayout>
                }
            >
                <SparkViewer />
            </Suspense>
        </>
    );
};

// the viewer renders the layout itself, replacing the site header with the
// viewer toolbar (which has the logo & theme toggle)
ViewerPage.getLayout = page => page;

export default ViewerPage;

const ThumbnailMetaTags = ({ code }: ViewerPageProps) => {
    return (
        <Head>
            <title>{`spark | ${code}`}</title>
            <meta
                property="og:image"
                content={`${env.NEXT_PUBLIC_SPARK_BASE_URL}/thumb/${code}.png`}
                key="og-image"
            />
            <meta
                name="twitter:image"
                content={`${env.NEXT_PUBLIC_SPARK_BASE_URL}/thumb/${code}.png`}
                key="twitter-image"
            />
            <meta
                name="twitter:card"
                content="summary_large_image"
                key="twitter-card"
            />
        </Head>
    );
};

// Just pass the query parameter to the component during SSR
// (seems like a bit of a waste, but it's the only way as this page is a dynamic route)
export async function getServerSideProps({
    query,
    res,
}: GetServerSidePropsContext) {
    res.setHeader('Cache-Control', 'public, maxage=31536000');
    return { props: { code: query.code } };
}
