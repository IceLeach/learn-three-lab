import React from 'react';
import { Link } from 'umi';
import { Typography } from 'antd';
import styles from './index.less';

const Guide: React.FC = () => {
  return (
    <div className={styles.container}>
      <Typography>
        <Typography.Title level={2}>导航</Typography.Title>
        <Typography.Paragraph>
          <ul>
            <li><Link to='/cube'>第一个 3D 场景：Scene / Camera / Renderer</Link></li>
            <li><Link to='/camera-frustum'>深入理解透视相机与视椎体</Link></li>
          </ul>
        </Typography.Paragraph>
      </Typography>
    </div>
  );
}

export default Guide;
